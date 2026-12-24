import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const accessTokenMinutes = () => {
  const minutes = Number(process.env.ACCESS_TOKEN_MINUTES || 15);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    throw new Error('ACCESS_TOKEN_MINUTES must be an integer between 1 and 1440');
  }
  return minutes;
};

export const accessToken = (user) =>
  jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: `${accessTokenMinutes()}m` },
  );

export const refreshToken = (user) =>
  jwt.sign(
    { sub: user.id, kind: 'refresh', jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: `${process.env.REFRESH_TOKEN_DAYS || 7}d` },
  );

// Refresh tokens are high-entropy JWTs. A fast one-way digest allows indexed
// lookup and revocation without storing a reusable bearer credential.
export const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const refreshTokenDays = () => {
  const days = Number(process.env.REFRESH_TOKEN_DAYS || 7);
  if (!Number.isInteger(days) || days < 1 || days > 90) {
    throw new Error('REFRESH_TOKEN_DAYS must be an integer between 1 and 90');
  }
  return days;
};
