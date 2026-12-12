import { createClient, SocketTimeoutError } from 'redis';
import { randomUUID } from 'node:crypto';
let client: ReturnType<typeof createClient> | undefined;
let connecting: Promise<ReturnType<typeof createClient>> | undefined;
let retryAfter = 0;
const scoped = (key: string) => `${process.env.CACHE_NAMESPACE || 'commerce'}:${key}`;
function resetClient() {
  if (client?.isOpen) {
    try {
      client.destroy();
    } catch {
      /* ignore */
    }
  }
  client = undefined;
  connecting = undefined;
}
async function bounded<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          retryAfter = Date.now() + 10_000;
          resetClient();
          reject(new Error('Cache timeout'));
        }, Number(process.env.REDIS_COMMAND_TIMEOUT_MS || 1500));
      }),
    ]);
  } finally {
    clearTimeout(timer!);
  }
}
export async function getRedis() {
  if (!process.env.REDIS_URL || Date.now() < retryAfter) return null;
  if (!client) {
    client = createClient({
      url: process.env.REDIS_URL,
      disableOfflineQueue: true,
      socket: {
        connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS || 2000),
        // Redis can send its own TCP keepalives. Close the socket before they keep Railway awake.
        keepAlive: false,
        socketTimeout: 10_000,
        reconnectStrategy: false,
      },
    });
    client.on('error', (error) => {
      if (error instanceof SocketTimeoutError) return;
      retryAfter = Date.now() + 10_000;
      resetClient();
    });
  }
  try {
    if (!connecting && !client.isOpen) {
      connecting = client.connect().finally(() => {
        connecting = undefined;
      });
    }
    await connecting;
    return client?.isReady ? client : null;
  } catch {
    retryAfter = Date.now() + 10_000;
    resetClient();
    return null;
  }
}
export async function cacheGet(key: string): Promise<string | null> {
  try { const redis = await getRedis(); return redis ? await bounded(redis.get(scoped(key))) : null; } catch { return null; }
}
export async function cacheSet(key: string, value: string, ttl: number) {
  try { const redis = await getRedis(); if (redis) await bounded(redis.set(scoped(key), value, { EX: ttl })); } catch { /* Cache outages never reject commerce operations. */ }
}
const generationKey = 'commerce:v1:catalog-generation';
const scopeGenerationKey = (scope: string) => `commerce:v1:scope-gen:${scope}`;
// Read the generation(s) and response atomically in one network round trip.
export async function catalogLookup(
  hash: string,
  scope?: string
): Promise<{ generation: string; cached: string | null } | null> {
  try {
    const redis = await getRedis();
    if (!redis) return null;
    if (!scope) {
      const result = (await bounded(
        redis.eval(
          `
      local g = redis.call('GET', KEYS[1])
      if not g then g = ARGV[1]; redis.call('SET', KEYS[1], g) end
      return {g, redis.call('GET', ARGV[2] .. g .. ':' .. ARGV[3]) or ''}
    `,
          { keys: [scoped(generationKey)], arguments: [randomUUID(), scoped('commerce:v2:catalog:'), hash] }
        )
      )) as string[];
      return { generation: result[0], cached: result[1] || null };
    }
    const result = (await bounded(
      redis.eval(
        `
      local g = redis.call('GET', KEYS[1])
      if not g then g = ARGV[1]; redis.call('SET', KEYS[1], g) end
      local s = redis.call('GET', KEYS[2])
      if not s then s = ARGV[2]; redis.call('SET', KEYS[2], s) end
      local gen = g .. ':' .. s
      return {gen, redis.call('GET', ARGV[3] .. gen .. ':' .. ARGV[4]) or ''}
    `,
        {
          keys: [scoped(generationKey), scoped(scopeGenerationKey(scope))],
          arguments: [randomUUID(), randomUUID(), scoped('commerce:v2:catalog:'), hash],
        }
      )
    )) as string[];
    return { generation: result[0], cached: result[1] || null };
  } catch {
    return null;
  }
}
export async function catalogStore(
  hash: string,
  generation: string,
  value: string,
  ttl = 60,
  scope?: string
) {
  try {
    const redis = await getRedis();
    if (!redis) return;
    // A write committed during a cache miss must not let that old response reappear.
    if (!scope) {
      await bounded(
        redis.eval(
          `
      if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
      redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[3]); return 1
    `,
          {
            keys: [scoped(generationKey), scoped(`commerce:v2:catalog:${generation}:${hash}`)],
            arguments: [generation, value, String(ttl)],
          }
        )
      );
      return;
    }
    const [globalGen, scopeGen] = generation.split(':');
    await bounded(
      redis.eval(
        `
      if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
      if redis.call('GET', KEYS[2]) ~= ARGV[2] then return 0 end
      redis.call('SET', KEYS[3], ARGV[3], 'EX', ARGV[4]); return 1
    `,
        {
          keys: [
            scoped(generationKey),
            scoped(scopeGenerationKey(scope)),
            scoped(`commerce:v2:catalog:${generation}:${hash}`),
          ],
          arguments: [globalGen || '', scopeGen || '', value, String(ttl)],
        }
      )
    );
  } catch { /* Cache failure does not fail catalog requests. */ }
}
export async function catalogGeneration() {
  try {
    const redis = await getRedis();
    if (!redis) return null;
    return await bounded(redis.eval("local v = redis.call('GET', KEYS[1]); if v then return v end; redis.call('SET', KEYS[1], ARGV[1]); return ARGV[1]", { keys: [scoped(generationKey)], arguments: [randomUUID()] })) as string;
  } catch { return null; }
}
export async function invalidateCatalog(scopes?: string | string[]) {
  try {
    const redis = await getRedis();
    if (!redis) return;
    if (!scopes || (Array.isArray(scopes) && scopes.length === 0)) {
      await bounded(redis.set(scoped(generationKey), randomUUID()));
      return;
    }
    const list = Array.isArray(scopes) ? [...new Set(scopes.filter(Boolean))] : [scopes];
    await Promise.all(
      list.map((scope) => bounded(redis.set(scoped(scopeGenerationKey(scope)), randomUUID())))
    );
  } catch { /* Short TTL bounds stale reads during outages. */ }
}
export async function closeRedis() { resetClient(); }
