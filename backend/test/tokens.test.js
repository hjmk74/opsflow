import test from 'node:test';
import assert from 'node:assert/strict';
import { hashRefreshToken, refreshTokenDays } from '../src/utils/tokens.js';

test('refresh token hashes are deterministic SHA-256 digests', () => {
  const token = 'sample-high-entropy-refresh-token';
  const first = hashRefreshToken(token);
  const second = hashRefreshToken(token);

  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.notEqual(first, token);
});

test('refresh token hashes differ for different token values', () => {
  assert.notEqual(hashRefreshToken('token-a'), hashRefreshToken('token-b'));
});

test('refresh token lifetime defaults to seven days', () => {
  const previous = process.env.REFRESH_TOKEN_DAYS;
  delete process.env.REFRESH_TOKEN_DAYS;
  try {
    assert.equal(refreshTokenDays(), 7);
  } finally {
    if (previous === undefined) delete process.env.REFRESH_TOKEN_DAYS;
    else process.env.REFRESH_TOKEN_DAYS = previous;
  }
});

test('refresh token lifetime rejects unsafe configuration', () => {
  const previous = process.env.REFRESH_TOKEN_DAYS;
  process.env.REFRESH_TOKEN_DAYS = '0';
  try {
    assert.throws(() => refreshTokenDays(), /between 1 and 90/);
  } finally {
    if (previous === undefined) delete process.env.REFRESH_TOKEN_DAYS;
    else process.env.REFRESH_TOKEN_DAYS = previous;
  }
});
