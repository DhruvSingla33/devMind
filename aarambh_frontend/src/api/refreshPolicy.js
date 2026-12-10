// Pure, dependency-free decision logic for the API client's auto token-refresh.
// Kept in its own module (and written in CommonJS) so it can be unit-tested
// with Node's built-in test runner without pulling in the React Native / Expo
// runtime that client.js depends on.
//
// The bug this guards against: a logged-in (e.g. Pro) user whose 1-day access
// token has expired would reload the page, call GET /auth/me, get a 401, and be
// logged out — because the client used to skip refresh for ANY '/auth/' URL,
// including /auth/me. The fix: only skip refresh for the TOKEN-ISSUING
// endpoints (where a 401 means bad credentials / invalid OTP, not an expired
// token); every other endpoint — including /auth/me and /auth/change-password —
// refreshes the access token once and retries.

// A 401 from these means "bad credentials / invalid code", not "expired access
// token", so the client must NOT refresh-and-retry them.
const TOKEN_ISSUING_ENDPOINTS = [
  '/auth/login',
  '/auth/signup', // also covers /auth/signup/verify and /auth/signup/verify-otp
  '/auth/refresh-token', // refreshing the refresh call would loop
  '/auth/google',
  '/auth/send-otp',
  '/auth/verify-otp',
  '/auth/reset-password',
];

const isTokenIssuingEndpoint = (url = '') =>
  TOKEN_ISSUING_ENDPOINTS.some((p) => String(url).includes(p));

/**
 * Should a failed request be transparently refreshed-and-retried once?
 * Only on a 401, only for authenticated (non token-issuing) endpoints, and only
 * if this request hasn't already been retried (prevents infinite loops).
 */
const shouldAttemptRefresh = ({ status, url, alreadyRetried } = {}) =>
  status === 401 && !alreadyRetried && !isTokenIssuingEndpoint(url);

module.exports = { TOKEN_ISSUING_ENDPOINTS, isTokenIssuingEndpoint, shouldAttemptRefresh };
