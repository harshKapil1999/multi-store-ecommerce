import dotenv from 'dotenv';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import {
  migratePlatformDatabase,
  platformDatabase,
  closePlatformDatabase,
} from '../config/platform-database';
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
async function main() {
  try {
    await migratePlatformDatabase();
    if (process.argv.includes('--create-admin')) {
      const email = process.env.PLATFORM_ADMIN_EMAIL?.trim().toLowerCase();
      const password = process.env.PLATFORM_ADMIN_PASSWORD;
      if (
        !email ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !password ||
        password.length < 12 ||
        password.length > 128
      )
        throw new Error(
          'Set PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD (12–128 characters) for initial provisioning.'
        );
      await platformDatabase().query(
        'INSERT INTO platform_administrator(id,email,name,password_hash) VALUES ($1,$2,$3,$4)',
        [
          randomBytes(12).toString('hex'),
          email,
          process.env.PLATFORM_ADMIN_NAME || 'Platform administrator',
          await bcrypt.hash(password, 12),
        ]
      );
    }
    console.log('Separate platform database is ready.');
  } finally {
    await closePlatformDatabase();
  }
}
main().catch((error) => {
  console.error(
    error.code === '23505' ? 'This platform administrator already exists.' : error.message
  );
  process.exitCode = 1;
});
