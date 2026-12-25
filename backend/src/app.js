import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import api from './routes/api.js';
import { authenticate } from './middleware/auth.js';
import { notFound, errorHandler } from './middleware/errors.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Non-browser clients such as health checks may omit Origin.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      const error = new Error('Origin is not allowed by CORS');
      error.status = 403;
      return callback(error);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});

app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authLimiter, auth);
app.get('/api/health', (_req, res) => res.json({ success: true, status: 'healthy' }));

app.use(
  '/api',
  authenticate,
  (req, res, next) => {
    if (req.user.role === 'test_viewer' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return res.status(403).json({
        success: false,
        message: 'This is a read-only test account. Contact the workspace owner for full access.',
      });
    }
    return next();
  },
  api,
);

app.use(notFound);
app.use(errorHandler);

export default app;
