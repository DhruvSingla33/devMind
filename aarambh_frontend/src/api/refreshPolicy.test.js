// Run: npm test   (uses Node's built-in test runner — no extra deps)
//
// These tests pin down the fix for the "Pro/free content re-locks on refresh
// even though I'm logged in" bug: GET /auth/me returning 401 (expired access
// token) MUST trigger a token refresh + retry, not a logout.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isTokenIssuingEndpoint, shouldAttemptRefresh } = require('./refreshPolicy');

test('THE BUG: /auth/me 401 on reload refreshes the token (does not log out)', () => {
  // Before the fix this was `false` (treated like any /auth/ URL) → user logged
  // out on reload. It must be `true` so the session is restored.
  assert.equal(
    shouldAttemptRefresh({ status: 401, url: '/auth/me', alreadyRetried: false }),
    true
  );
});

test('other authenticated endpoints also refresh on 401', () => {
  for (const url of ['/auth/change-password', '/payments', '/textbooks', '/progress', '/analytics']) {
    assert.equal(
      shouldAttemptRefresh({ status: 401, url, alreadyRetried: false }),
      true,
      `${url} should refresh on 401`
    );
  }
});

test('token-issuing endpoints do NOT refresh on 401 (401 = bad credentials)', () => {
  const endpoints = [
    '/auth/login',
    '/auth/signup',
    '/auth/signup/verify-otp',
    '/auth/refresh-token',
    '/auth/google',
    '/auth/send-otp',
    '/auth/verify-otp',
    '/auth/reset-password',
  ];
  for (const url of endpoints) {
    assert.equal(
      shouldAttemptRefresh({ status: 401, url, alreadyRetried: false }),
      false,
      `${url} must NOT refresh on 401`
    );
  }
});

test('never refresh twice for the same request (prevents infinite loop)', () => {
  assert.equal(
    shouldAttemptRefresh({ status: 401, url: '/auth/me', alreadyRetried: true }),
    false
  );
});

test('only 401 triggers refresh — not other error statuses', () => {
  for (const status of [200, 400, 403, 404, 500, 503]) {
    assert.equal(
      shouldAttemptRefresh({ status, url: '/auth/me', alreadyRetried: false }),
      false,
      `status ${status} must not refresh`
    );
  }
});

test('isTokenIssuingEndpoint classification', () => {
  assert.equal(isTokenIssuingEndpoint('/auth/me'), false);
  assert.equal(isTokenIssuingEndpoint('/auth/change-password'), false);
  assert.equal(isTokenIssuingEndpoint('/auth/login'), true);
  assert.equal(isTokenIssuingEndpoint('/auth/refresh-token'), true);
  assert.equal(isTokenIssuingEndpoint('/auth/signup/verify'), true);
  assert.equal(isTokenIssuingEndpoint(''), false);
  assert.equal(isTokenIssuingEndpoint(undefined), false);
});
