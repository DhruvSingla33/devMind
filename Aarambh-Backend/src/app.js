import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger.js';
import { UPLOADS_ROOT } from './middlewares/localUpload.middleware.js';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { ApiError } from './utils/ApiError.js';
import { globalLimiter, authLimiter } from './middlewares/rateLimiter.middleware.js';
import { cloudWatchRequestLogger } from './middlewares/logging.middleware.js';
import { handleWebhook } from './controllers/payment.controller.js';

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Trust proxy header for accurate IP rate limiting when deployed behind AWS ALB/EC2/ECS
app.set('trust proxy', 1);

// Security Middlewares
app.use(helmet());
app.use(cors());

// Global Rate Limiter (100 req/min)
app.use('/api', globalLimiter);

// Strict Rate Limiter on Authentication Endpoints
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/signup', authLimiter);
app.use('/api/v1/client/auth/login', authLimiter);
app.use('/api/v1/client/auth/signup', authLimiter);

// AWS CloudWatch Request-Response Audit Logger Middleware
app.use(cloudWatchRequestLogger);

// Morgan Console Logger
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Razorpay webhook: must be registered BEFORE express.json() so the signature
// can be checked against the exact raw bytes Razorpay sent.
app.post(
  '/api/v1/payments/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  handleWebhook
);

// Body Parsing Middlewares
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));

// Locally-uploaded files (textbook/chapter PDFs, images) — see
// localUpload.middleware.js. Parallel to the (currently unused) S3 flow in
// s3.service.js, which is left in place for later.
app.use('/uploads', express.static(UPLOADS_ROOT));

// Super-admin dashboard (single-page app served same-origin as the API, so it
// can call /api/v1/admin/* with the admin's Bearer token without CORS issues).
// The page itself is public; every data call it makes is JWT + admin-role
// guarded by the /api/v1/admin/dashboard routes.
app.get('/admin', (req, res) => {
  // Never cache the admin shell, so a redeploy of the dashboard is picked up on
  // the next load instead of the browser running a stale copy.
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// The dashboard's script, served same-origin. helmet's CSP is `script-src
// 'self'` (inline scripts are blocked), so the page loads its JS from here
// rather than inline.
app.get('/admin.js', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.type('application/javascript');
  res.sendFile(path.join(__dirname, '../public/admin.js'));
});

// Swagger API Documentation UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Primary API Routes (Sectioned into /client and /admin)
app.use('/api/v1', routes);

// Handle 404 Undefined Routes
app.use((req, res, next) => {
  next(new ApiError(404, `Cannot ${req.method} ${req.originalUrl}`));
});

// Global Centralized Error Handler
app.use(errorHandler);

export default app;
