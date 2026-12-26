// Run: npm test   (Node's built-in test runner — no extra deps)
//
// The "Add your mobile number" prompt must show ONLY after Google Sign-In for
// an account with no phone, and never again once a number is saved.

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { SIGN_IN_METHODS: M, shouldShowPhonePrompt, formatPhoneForSave } = require('./phonePromptPolicy');

const googleUser = (extra = {}) => ({ _id: 'g1', email: 'g@x.com', authProvider: 'google', ...extra });
const localUser = (extra = {}) => ({ _id: 'l1', email: 'l@x.com', authProvider: 'local', ...extra });
const phoneUser = (extra = {}) => ({ _id: 'p1', authProvider: 'phone', phone: '+919876543210', ...extra });
const show = (args) => shouldShowPhonePrompt(args);

describe('shows after Google Sign-In without a phone', () => {
  test('new Google sign-up (no phone yet)', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.GOOGLE }), true);
  });

  test('phone empty string / whitespace / null counts as missing', () => {
    for (const phone of ['', '   ', null, undefined]) {
      assert.equal(show({ user: googleUser({ phone }), signInMethod: M.GOOGLE }), true, `phone=${phone}`);
    }
  });

  test('email/password account that signs in with Google (same email) and has no phone', () => {
    // Backend keeps authProvider 'local' for these, so the session method decides.
    assert.equal(show({ user: localUser({ googleId: 'sub' }), signInMethod: M.GOOGLE }), true);
  });

  test('reload after Google sign-in: method restored from storage → still shows', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.GOOGLE, isBootstrapping: false }), true);
  });

  test('session from before tracking existed (method null) for a Google account → shows', () => {
    assert.equal(show({ user: googleUser(), signInMethod: null }), true);
  });
});

describe('never shows for other sign-in methods', () => {
  test('email + password login, account has no phone', () => {
    assert.equal(show({ user: localUser(), signInMethod: M.PASSWORD }), false);
  });

  test('email + password login on an account that also has Google linked', () => {
    assert.equal(show({ user: localUser({ googleId: 'sub' }), signInMethod: M.PASSWORD }), false);
  });

  test('Google-created account that later logs in with a password', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.PASSWORD }), false);
  });

  test('email/password signup', () => {
    assert.equal(show({ user: localUser({ phone: '+919876543210' }), signInMethod: M.SIGNUP }), false);
  });

  test('email OTP login, account has no phone', () => {
    assert.equal(show({ user: localUser(), signInMethod: M.OTP }), false);
  });

  test('phone OTP login', () => {
    assert.equal(show({ user: phoneUser(), signInMethod: M.OTP }), false);
  });

  test('old session (method null) for a non-Google account without phone', () => {
    assert.equal(show({ user: localUser(), signInMethod: null }), false);
    assert.equal(show({ user: { _id: 'x', authProvider: 'phone' }, signInMethod: null }), false);
  });
});

describe('never shows once a number is saved', () => {
  test('right after saving (user.phone now set) it closes', () => {
    assert.equal(show({ user: googleUser({ phone: '+919876543210' }), signInMethod: M.GOOGLE }), false);
  });

  test('next Google sign-in returns the saved phone → does not show', () => {
    assert.equal(show({ user: googleUser({ phone: '+919876543210' }), signInMethod: M.GOOGLE }), false);
  });

  test('legacy 10-digit phone without +91 also counts as saved', () => {
    assert.equal(show({ user: googleUser({ phone: '9876543210' }), signInMethod: M.GOOGLE }), false);
  });
});

describe('other states', () => {
  test('logged out', () => {
    assert.equal(show({ user: null, signInMethod: null }), false);
  });

  test('while the session is still being restored', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.GOOGLE, isBootstrapping: true }), false);
  });

  test('"Skip for now" hides it for that user only', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.GOOGLE, skippedFor: 'g1' }), false);
    assert.equal(show({ user: googleUser({ _id: 'g2' }), signInMethod: M.GOOGLE, skippedFor: 'g1' }), true);
  });

  test('after skip + logout (skip cleared) a new Google sign-in asks again', () => {
    assert.equal(show({ user: googleUser(), signInMethod: M.GOOGLE, skippedFor: null }), true);
  });

  test('no arguments at all does not throw', () => {
    assert.equal(shouldShowPhonePrompt(), false);
  });
});

describe('formatPhoneForSave', () => {
  test('valid Indian number → E.164', () => {
    assert.deepEqual(formatPhoneForSave('91', '98765 43210'), { phone: '+919876543210' });
    assert.deepEqual(formatPhoneForSave('91', '987-654-3210'), { phone: '+919876543210' });
  });

  test('Indian number with pasted 91 or leading 0 is cleaned', () => {
    assert.deepEqual(formatPhoneForSave('91', '919876543210'), { phone: '+919876543210' });
    assert.deepEqual(formatPhoneForSave('91', '+91 98765 43210'), { phone: '+919876543210' });
    assert.deepEqual(formatPhoneForSave('91', '09876543210'), { phone: '+919876543210' });
  });

  test('invalid Indian numbers are rejected', () => {
    for (const n of ['12345', '98765', '1234567890', '5876543210', '98765432101']) {
      assert.ok(formatPhoneForSave('91', n).error, n);
    }
  });

  test('empty input is rejected', () => {
    assert.equal(formatPhoneForSave('91', '').error, 'Enter your mobile number.');
    assert.ok(formatPhoneForSave('91', '  - ').error);
  });

  test('other countries: accepted when 7–15 digits in all', () => {
    assert.deepEqual(formatPhoneForSave('44', '7911 123456'), { phone: '+447911123456' });
    assert.deepEqual(formatPhoneForSave('1', '415 555 2671'), { phone: '+14155552671' });
    assert.ok(formatPhoneForSave('44', '12').error);
    assert.ok(formatPhoneForSave('1', '1234567890123456').error);
  });

  test('every accepted value passes the backend PATCH /auth/me pattern', () => {
    const backend = /^(\+[1-9]\d{6,14}|[6-9]\d{9})$/;
    for (const [dial, n] of [['91', '9876543210'], ['44', '7911123456'], ['1', '4155552671'], ['971', '501234567']]) {
      const { phone } = formatPhoneForSave(dial, n);
      assert.match(phone, backend);
    }
  });
});
