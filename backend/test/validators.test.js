import test from 'node:test';
import assert from 'node:assert/strict';
import { loginSchema, profileSchema } from '../src/validators/auth.js';
import { leaveRequestSchema } from '../src/validators/requests.js';

test('login schema normalizes email and rejects malformed payloads', () => {
  const parsed = loginSchema.safeParse({ email: ' USER@Example.com ', password: 'secret' });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.email, 'user@example.com');
  assert.equal(loginSchema.safeParse({ email: 'invalid', password: '' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'user@example.com', password: 'secret', role: 'admin' }).success, false);
});

test('profile schema enforces bounded name and valid email', () => {
  assert.equal(profileSchema.safeParse({ name: ' Huda ', email: 'HUDA@example.com' }).data.name, 'Huda');
  assert.equal(profileSchema.safeParse({ name: '', email: 'not-an-email' }).success, false);
});

test('leave request schema rejects invalid dates and reversed ranges', () => {
  const valid = { type: 'Annual Leave', start_date: '2026-12-25', end_date: '2026-12-27', reason: 'Family' };
  assert.equal(leaveRequestSchema.safeParse(valid).success, true);
  assert.equal(leaveRequestSchema.safeParse({ ...valid, start_date: '2026-02-30' }).success, false);
  assert.equal(leaveRequestSchema.safeParse({ ...valid, end_date: '2026-12-24' }).success, false);
  assert.equal(leaveRequestSchema.safeParse({ ...valid, type: 'Unknown' }).success, false);
});
