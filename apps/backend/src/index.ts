import { shippingWebhook } from './controllers/shipping.controller';
import express, { Application } from 'express';
import zlib from 'node:zlib';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import helmet from 'helmet';
import { disconnectDB } from './config/database';
import { closeRedis } from './services/cache.service';
import { catalogCache } from './middleware/catalog-cache';
import { connectDB } from './config/database';
import { errorHandler } from './middleware/error-handler';
import { validateStoreContext } from './middleware/store-context';

// Import routes
import platformRoutes from './routes/platform.routes';
import { closePlatformDatabase } from './config/platform-database';
import storeRoutes from './routes/store.routes';
import billboardRoutes from './routes/billboard.routes';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';
import orderRoutes from './routes/order.routes';
import userRoutes from './routes/user.routes';
import uploadRoutes from './routes/upload.routes';
import pageRoutes from './routes/page.routes';
import newsletterRoutes from './routes/newsletter.routes';
import variantRoutes from './routes/variant.routes';
import transactionRoutes from './routes/transaction.routes';
import paymentRoutes from './routes/payment.routes';
import customerRoutes from './routes/customer.routes';
import { optionalAuthenticate } from './middleware/auth';
import { apiRateLimit } from './middleware/rate-limit';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (process.env.NODE_ENV === 'production') {
  const requiredEnvironment = [
    ...(process.env.DATABASE_CONNECTION_STRING ? [] : ['DATABASE_URL']),
    'JWT_SECRET',
    'SESSION_SECRET',
    'ALLOWED_ORIGINS',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_WEBHOOK_SECRET',
    ...(process.env.MAIL_API_URL ? ['MAIL_API_TOKEN'] : ['SMTP_USER', 'SMTP_PASS']),
    'PUBLIC_STOREFRONT_URL',
  ];
  const missing = requiredEnvironment.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
  if (process.env.MAIL_API_URL && new URL(process.env.MAIL_API_URL).protocol !== 'https:') {
    throw new Error('MAIL_API_URL must use HTTPS');
  }
}

const app: Application = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
const allowedOrigins = (
  process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:3001'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const isLocalDevOrigin = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        (process.env.NODE_ENV !== 'production' && isLocalDevOrigin(origin))
      ) {
        callback(null, true);
      } else {
        console.warn(`CORS blocked origin: ${origin}`);
        callback(null, false);
      }
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buffer) => {
      if (/^\/api\/v1\/payment\/webhook\/?$/.test(req.url?.split('?')[0] || '')) {
        (req as express.Request & { rawBody?: string }).rawBody = buffer.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: false, limit: '64kb', parameterLimit: 100 }));
app.use(cookieParser());
// Lightweight built-in gzip/brotli compression for larger JSON responses (>1KB)
app.use((req, res, next) => {
  const accept = String(req.headers['accept-encoding'] || '');
  const encoding = /\bbr\b/i.test(accept) ? 'br' : /\bgzip\b/i.test(accept) ? 'gzip' : null;
  if (!encoding) return next();
  const originalSend = res.send.bind(res);
  res.send = ((body?: any) => {
    if (
      res.headersSent ||
      res.getHeader('Content-Encoding') ||
      res.statusCode === 204 ||
      res.statusCode === 304 ||
      body === undefined ||
      body === null
    ) {
      return originalSend(body);
    }
    const contentType = String(res.getHeader('Content-Type') || '');
    const buf = Buffer.isBuffer(body)
      ? body
      : typeof body === 'string'
        ? Buffer.from(body)
        : Buffer.from(JSON.stringify(body));
    if (
      buf.byteLength < 1024 ||
      (contentType && !/json|text|javascript|xml|svg/i.test(contentType))
    ) {
      return originalSend(body);
    }
    try {
      const compressed =
        encoding === 'br'
          ? zlib.brotliCompressSync(buf, {
              params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
            })
          : zlib.gzipSync(buf, { level: 6 });
      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(compressed.byteLength));
      return originalSend(compressed);
    } catch {
      return originalSend(body);
    }
  }) as express.Response['send'];
  next();
});
app.use(
  morgan(':method :url :status :response-time ms', {
    skip: (req) => /users|orders|customers|transactions|payment/.test(req.originalUrl),
  })
);
app.use('/api/v1', (_req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
});
app.use('/api/v1', (req, res, next) => {
  // Never throttle authenticated payment/shipping provider webhooks.
  if (req.method === 'POST' && /^\/(?:payment\/webhook|delivery\/events)\/?$/.test(req.path)) {
    return next();
  }
  return apiRateLimit(req, res, next);
});

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'E-commerce API Server',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      stores: '/api/v1/stores',
      billboards: '/api/v1/stores/:storeId/billboards',
      categories: '/api/v1/stores/:storeId/categories',
      products: '/api/v1/stores/:storeId/products',
      pages: '/api/v1/stores/:storeId/pages',
      orders: '/api/v1/orders',
      users: '/api/v1/users',
      upload: '/api/v1/media',
    },
  });
});

// Liveness must not wake the database or create periodic SQL activity.
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1', catalogCache);

app.post('/api/v1/delivery/events', shippingWebhook);

// Store Management API
app.use('/api/v1/platform', platformRoutes);
app.use('/api/v1/stores', storeRoutes);

// Store-scoped APIs with context validation
app.use(
  '/api/v1/stores/:storeId/billboards',
  optionalAuthenticate,
  validateStoreContext,
  billboardRoutes
);
app.use(
  '/api/v1/stores/:storeId/categories',
  optionalAuthenticate,
  validateStoreContext,
  categoryRoutes
);
app.use(
  '/api/v1/stores/:storeId/products',
  optionalAuthenticate,
  validateStoreContext,
  productRoutes
);
app.use('/api/v1/stores/:storeId/pages', optionalAuthenticate, validateStoreContext, pageRoutes);
app.use(
  '/api/v1/stores/:storeId/newsletter',
  optionalAuthenticate,
  validateStoreContext,
  newsletterRoutes
);
app.use(
  '/api/v1/stores/:storeId/customers',
  optionalAuthenticate,
  validateStoreContext,
  customerRoutes
);

// Other routes
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/media', uploadRoutes);

// Variant routes (public and admin)
app.use('/api/v1', variantRoutes);

// Transaction routes (admin)
app.use('/api/v1/transactions', transactionRoutes);

// Payment routes
app.use('/api/v1/payment', paymentRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handling
app.use(errorHandler);

async function startServer() {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  // Keep alive longer than standard reverse proxy / load balancer 60s idle timeouts to avoid 502s.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  const shutdown = (signal: string) => {
    console.log(`${signal} received; draining HTTP requests.`);
    const forceExit = setTimeout(() => process.exit(1), 9_000);
    forceExit.unref();

    server.close(async (error) => {
      try {
        await closePlatformDatabase();
        await disconnectDB();
        await closeRedis();
      } finally {
        clearTimeout(forceExit);
        process.exit(error ? 1 : 0);
      }
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

if (require.main === module)
  startServer().catch((error) => {
    console.error('Backend startup failed:', error);
    process.exit(1);
  });

export default app;
