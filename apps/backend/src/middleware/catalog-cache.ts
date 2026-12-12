import { Request, Response, NextFunction } from 'express';
import { createHash } from 'node:crypto';
import { catalogLookup, catalogStore } from '../services/cache.service';

function canonicalUrl(raw: string): string {
  const idx = raw.indexOf('?');
  if (idx === -1) return raw;
  const pathname = raw.slice(0, idx);
  const params = new URLSearchParams(raw.slice(idx + 1));
  const sorted = new URLSearchParams([...params.entries()].sort(([a], [b]) => a.localeCompare(b)));
  const qs = sorted.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function cacheScope(url: string): string | undefined {
  const storeMatch = url.match(/^\/api\/v1\/stores\/([a-f0-9]{24})(?:\/|\?|$)/i);
  if (storeMatch) return `store:${storeMatch[1]}`;
  if (/^\/api\/v1\/(?:products\/[^/]+\/variants|variants\/[^/?]+)/.test(url)) return 'variants';
  return undefined;
}

// Cache only anonymous catalog responses. Accounts, orders, payment and admin
// responses are never cached. The generation changes after catalog/stock commits.
export async function catalogCache(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'GET' || req.headers.authorization || req.headers.cookie ||
      !/^\/api\/v1\/(stores(?:\/[^/]+)*(?:\?.*)?|products\/[^/]+\/variants(?:\?.*)?|variants\/[^/?]+(?:\?.*)?)$/.test(req.originalUrl) ||
      /\/(orders|customers|newsletter|stats|admin)(\/|\?|$)/.test(req.originalUrl)) return next();
  const scope = cacheScope(req.originalUrl);
  const hash = createHash('sha256').update(canonicalUrl(req.originalUrl)).digest('hex');
  const lookup = await catalogLookup(hash, scope);
  if (!lookup) return next();
  if (lookup.cached) { res.setHeader('X-Cache', 'HIT'); return res.type('json').send(lookup.cached); }
  const sendJson = res.json.bind(res);
  const sendRaw = res.send.bind(res);
  res.json = ((body: unknown) => {
    if (res.statusCode === 200) {
      const serialized = JSON.stringify(body);
      // Await cache storage before ending the request (Cloud Run throttles after response).
      if (Buffer.byteLength(serialized) < 512_000) {
        void catalogStore(hash, lookup.generation, serialized, 60, scope).then(() => {
          res.type('json');
          sendRaw(serialized);
        });
        return res;
      }
      res.type('json');
      return sendRaw(serialized);
    }
    return sendJson(body);
  }) as Response['json'];
  res.setHeader('X-Cache', 'MISS');
  next();
}
