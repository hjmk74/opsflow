import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { accessToken, refreshToken, hashRefreshToken, refreshTokenDays } from '../utils/tokens.js';
import { authenticate } from '../middleware/auth.js';
import { loginSchema, profileSchema } from '../validators/auth.js';

const r = Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax',
  path: '/api/auth',
};

const setRefreshCookie = (res, token) => {
  res.cookie('opsflow_refresh', token, {
    ...cookieOptions,
    maxAge: refreshTokenDays() * 24 * 60 * 60 * 1000,
  });
};

const clearRefreshCookie = (res) => res.clearCookie('opsflow_refresh', cookieOptions);

r.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid email and password.',
      });
    }
    const { email, password } = parsed.data;

    const [rows] = await db.query(
      `SELECT u.id,u.name,u.email,u.password_hash,u.role,u.department_id,
              d.name department_name
       FROM users u
       LEFT JOIN departments d ON d.id=u.department_id
       WHERE u.email=? AND u.is_active=1`,
      [email],
    );

    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const refresh = refreshToken(user);
    await db.query(
      `INSERT INTO refresh_tokens(user_id,token_hash,expires_at)
       VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
      [user.id, hashRefreshToken(refresh), refreshTokenDays()],
    );

    setRefreshCookie(res, refresh);
    return res.json({
      success: true,
      data: {
        accessToken: accessToken(user),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          department_id: user.department_id,
          department_name: user.department_name,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
});

r.post('/refresh', async (req, res, next) => {
  const token = req.cookies?.opsflow_refresh;
  if (!token) {
    clearRefreshCookie(res);
    return res.status(401).json({ success: false, message: 'Refresh session missing' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    if (payload.kind !== 'refresh' || !payload.sub) {
      clearRefreshCookie(res);
      return res.status(401).json({ success: false, message: 'Invalid refresh session' });
    }
  } catch {
    clearRefreshCookie(res);
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh session' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock only the presented token row. The unique token_hash index keeps
    // refresh operations efficient even when an account has many device sessions.
    const suppliedHash = hashRefreshToken(token);
    const [tokens] = await connection.query(
      `SELECT id,expires_at,revoked_at
       FROM refresh_tokens
       WHERE user_id=? AND token_hash=?
       LIMIT 1
       FOR UPDATE`,
      [payload.sub, suppliedHash],
    );

    const matched = tokens[0];

    if (!matched) {
      await connection.rollback();
      clearRefreshCookie(res);
      return res.status(401).json({ success: false, message: 'Refresh session is not recognized' });
    }

    const expiry = new Date(matched.expires_at).getTime();
    if (matched.revoked_at || !Number.isFinite(expiry) || expiry <= Date.now()) {
      // A previously-used token is not accepted again. Revoke any remaining
      // sessions for the account as a conservative replay response.
      await connection.query(
        'UPDATE refresh_tokens SET revoked_at=UTC_TIMESTAMP() WHERE user_id=? AND revoked_at IS NULL',
        [payload.sub],
      );
      await connection.commit();
      clearRefreshCookie(res);
      return res
        .status(401)
        .json({ success: false, message: 'Refresh session has expired or been revoked' });
    }

    const [users] = await connection.query(
      `SELECT u.id,u.name,u.email,u.role,u.department_id,d.name department_name
       FROM users u
       LEFT JOIN departments d ON d.id=u.department_id
       WHERE u.id=? AND u.is_active=1`,
      [payload.sub],
    );

    if (!users[0]) {
      await connection.query(
        'UPDATE refresh_tokens SET revoked_at=UTC_TIMESTAMP() WHERE user_id=? AND revoked_at IS NULL',
        [payload.sub],
      );
      await connection.commit();
      clearRefreshCookie(res);
      return res.status(401).json({ success: false, message: 'Account unavailable' });
    }

    await connection.query(
      'UPDATE refresh_tokens SET revoked_at=UTC_TIMESTAMP() WHERE id=? AND revoked_at IS NULL',
      [matched.id],
    );

    const nextRefresh = refreshToken(users[0]);
    await connection.query(
      `INSERT INTO refresh_tokens(user_id,token_hash,expires_at)
       VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
      [users[0].id, hashRefreshToken(nextRefresh), refreshTokenDays()],
    );

    await connection.commit();
    setRefreshCookie(res, nextRefresh);
    return res.json({
      success: true,
      data: { accessToken: accessToken(users[0]) },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        // Preserve the original failure; rollback errors are secondary.
        console.error('Refresh transaction rollback failed', {
          code: rollbackError.code || 'ROLLBACK_FAILED',
        });
      }
    }
    return next(error);
  } finally {
    connection?.release();
  }
});

r.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies?.opsflow_refresh;
    if (token) {
      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
      } catch {
        // An invalid/expired token still gets its browser cookie cleared.
      }

      if (payload?.kind === 'refresh' && payload.sub) {
        // Do not swallow database failures: report them so session revocation
        // is not falsely reported as successful.
        await db.query(
          `UPDATE refresh_tokens
           SET revoked_at=UTC_TIMESTAMP()
           WHERE user_id=? AND token_hash=? AND revoked_at IS NULL`,
          [payload.sub, hashRefreshToken(token)],
        );
      }
    }
    clearRefreshCookie(res);
    return res.json({ success: true, message: 'Signed out' });
  } catch (error) {
    return next(error);
  }
});

r.get('/me', authenticate, (req, res) => res.json({ success: true, data: { user: req.user } }));

r.patch('/me', authenticate, async (req, res, next) => {
  try {
    if (req.user.role === 'test_viewer') {
      return res.status(403).json({
        success: false,
        message: 'This is a read-only test account.',
      });
    }

    const parsed = profileSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid name and email address.',
      });
    }
    const { name, email } = parsed.data;

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query('UPDATE users SET name=?,email=? WHERE id=?', [
        name,
        email,
        req.user.id,
      ]);
      await connection.query('UPDATE employees SET full_name=?,email=? WHERE user_id=?', [
        name,
        email,
        req.user.id,
      ]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    const [rows] = await db.query(
      `SELECT u.id,u.name,u.email,u.role,u.department_id,e.id employee_id,
              d.name department_name
       FROM users u
       LEFT JOIN employees e ON e.user_id=u.id
       LEFT JOIN departments d ON d.id=u.department_id
       WHERE u.id=?`,
      [req.user.id],
    );
    return res.json({ success: true, data: { user: rows[0] } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'That email address is already in use',
      });
    }
    return next(error);
  }
});

r.post('/forgot-password', (_req, res) =>
  res.status(501).json({
    success: false,
    message: 'Password reset delivery is not configured. Configure an email provider first.',
  }),
);

r.post('/reset-password', (_req, res) =>
  res.status(501).json({
    success: false,
    message: 'Password reset delivery is not configured. Configure an email provider first.',
  }),
);

export default r;
