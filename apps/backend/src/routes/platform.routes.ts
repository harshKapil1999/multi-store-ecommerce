import { Router, Response, NextFunction, Request } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { platformDatabase } from '../config/platform-database';
import { Store } from '../models/store.model';
import { User } from '../models/user.model';
import { AppError } from '../middleware/error-handler';
import { authRateLimit } from '../middleware/rate-limit';

const router: Router = Router();
interface PlatformRequest extends Request {
  administrator?: { id: string; email: string; name: string };
}
function secret() {
  const value = process.env.PLATFORM_JWT_SECRET;
  if (
    !value ||
    value.length < 32 ||
    value === process.env.JWT_SECRET ||
    value === process.env.SESSION_SECRET
  )
    throw new AppError('Configure a separate platform signing secret.', 503);
  return value;
}
router.post('/auth/login', authRateLimit, async (req, res, next) => {
  try {
    const input = z
      .object({
        email: z.email().transform((email) => email.toLowerCase()),
        password: z.string().min(1).max(128),
      })
      .parse(req.body);
    const result = await platformDatabase().query(
      'SELECT id,email,name,password_hash FROM platform_administrator WHERE email=$1 AND active=true',
      [input.email]
    );
    const admin = result.rows[0];
    if (!admin || !(await bcrypt.compare(input.password, admin.password_hash)))
      throw new AppError('Invalid platform credentials', 401);
    const token = jwt.sign({ sub: admin.id }, secret(), {
      algorithm: 'HS256',
      expiresIn: '8h',
      audience: 'platform',
      issuer: 'commerce-platform',
    });
    res.json({
      success: true,
      data: { token, administrator: { id: admin.id, email: admin.email, name: admin.name } },
    });
  } catch (error) {
    next(error);
  }
});
router.use(async (req: PlatformRequest, _res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace(/^Bearer /, '') || '';
    const payload = jwt.verify(token, secret(), {
      algorithms: ['HS256'],
      audience: 'platform',
      issuer: 'commerce-platform',
    });
    if (typeof payload === 'string' || !payload.sub)
      throw new AppError('Platform sign-in required', 401);
    const result = await platformDatabase().query(
      'SELECT id,email,name FROM platform_administrator WHERE id=$1 AND active=true',
      [payload.sub]
    );
    if (!result.rows[0]) throw new AppError('Platform sign-in required', 401);
    req.administrator = result.rows[0];
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError('Platform sign-in required', 401));
  }
});
router.get('/me', (req: PlatformRequest, res) => {
  res.json({ success: true, data: req.administrator });
});
router.get('/stores', async (_req, res, next) => {
  try {
    const stores = await Store.find({})
      .select('_id owner name slug isActive platformSuspended createdAt')
      .sort({ createdAt: -1 })
      .lean();
    const ownerIds = [...new Set(stores.map((store) => store.owner).filter(Boolean))] as string[];
    const owners = ownerIds.length
      ? await User.find({ _id: { $in: ownerIds } }).select('_id email name').lean()
      : [];
    const ownerMap = new Map(owners.map((owner) => [String(owner._id), owner]));
    const client = await platformDatabase().connect();
    try {
      await client.query('BEGIN');
      if (stores.length > 0) {
        const storeIds: string[] = [];
        const storeOwnerIds: (string | null)[] = [];
        const ownerEmails: (string | null)[] = [];
        const ownerNames: (string | null)[] = [];
        const names: string[] = [];
        const slugs: string[] = [];
        const actives: boolean[] = [];
        const createdAts: Date[] = [];
        for (const store of stores) {
          const owner = store.owner ? ownerMap.get(String(store.owner)) : undefined;
          storeIds.push(String(store._id));
          storeOwnerIds.push(store.owner || null);
          ownerEmails.push(owner?.email || null);
          ownerNames.push(owner?.name || null);
          names.push(store.name);
          slugs.push(store.slug);
          actives.push(Boolean(store.isActive && !store.platformSuspended));
          createdAts.push(new Date(store.createdAt));
        }
        await client.query(
          `INSERT INTO platform_store (store_id,owner_id,owner_email,owner_name,name,slug,active,created_at)
           SELECT * FROM unnest($1::text[],$2::text[],$3::text[],$4::text[],$5::text[],$6::text[],$7::boolean[],$8::timestamptz[])
           ON CONFLICT(store_id) DO UPDATE SET
             owner_id=excluded.owner_id,
             owner_email=excluded.owner_email,
             owner_name=excluded.owner_name,
             name=excluded.name,
             slug=excluded.slug,
             active=excluded.active,
             synced_at=now()`,
          [storeIds, storeOwnerIds, ownerEmails, ownerNames, names, slugs, actives, createdAts]
        );
      }
      await client.query('DELETE FROM platform_store WHERE NOT (store_id = ANY($1::text[]))', [
        stores.map((store) => store._id),
      ]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    res.json({
      success: true,
      data: (
        await platformDatabase().query('SELECT * FROM platform_store ORDER BY created_at DESC')
      ).rows,
    });
  } catch (error) {
    next(error);
  }
});
router.patch('/stores/:id', async (req: PlatformRequest, res, next) => {
  try {
    const { isActive } = z.object({ isActive: z.boolean() }).strict().parse(req.body);
    // Write an intent record before the cross-database update, then record success.
    await platformDatabase().query(
      'INSERT INTO platform_audit (administrator_id, action, store_id) VALUES ($1,$2,$3)',
      [req.administrator!.id, isActive ? 'activate_requested' : 'suspend_requested', req.params.id]
    );
    const store = await Store.findOneAndUpdate(
      { _id: req.params.id },
      { $set: { platformSuspended: !isActive } }
    );
    if (!store) throw new AppError('Store not found', 404);
    await platformDatabase().query(
      'UPDATE platform_store SET active=$1, synced_at=now() WHERE store_id=$2',
      [Boolean(store.isActive && isActive), req.params.id]
    );
    await platformDatabase().query(
      'INSERT INTO platform_audit (administrator_id, action, store_id) VALUES ($1,$2,$3)',
      [req.administrator!.id, isActive ? 'activated' : 'suspended', req.params.id]
    );
    res.json({ success: true, data: { _id: store._id, isActive } });
  } catch (error) {
    next(error);
  }
});
export default router;
