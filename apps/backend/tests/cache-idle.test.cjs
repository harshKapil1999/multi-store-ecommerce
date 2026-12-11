const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { closeRedis, getRedis } = require('../dist/services/cache.service');

test('Redis closes idle connections and reconnects immediately on demand', {
  skip: !process.env.TEST_REDIS_URL,
  timeout: 15_000,
}, async () => {
  process.env.REDIS_URL = process.env.TEST_REDIS_URL;
  try {
    const redis = await getRedis();
    assert.ok(redis?.isReady);
    assert.equal(await redis.ping(), 'PONG');

    const [error] = await once(redis, 'error', { signal: AbortSignal.timeout(12_000) });
    assert.equal(error.constructor.name, 'SocketTimeoutError');
    assert.equal(redis.isOpen, false);

    const [first, second] = await Promise.all([getRedis(), getRedis()]);
    assert.ok(first?.isReady);
    assert.equal(first, second);
    assert.equal(await first.ping(), 'PONG');
  } finally {
    await closeRedis();
    delete process.env.REDIS_URL;
  }
});
