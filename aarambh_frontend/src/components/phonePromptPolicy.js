// Decides whether the "Add your mobile number" prompt (PhonePrompt) shows.
// Kept free of React/RN imports so `npm test` can run it under plain Node.
//
// Rule: show ONLY when the current session was started with Google Sign-In and
// the account still has no phone number. Email/password, email-OTP and
// phone-OTP sign-ins never see it, even if their account has no phone.
//
// signInMethod is how THIS session signed in ('google' | 'password' | 'otp' |
// 'signup'), saved at sign-in time. It is null for sessions that started before
// this was tracked; for those we fall back to the account type, so an existing
// Google user who never re-logs in is still asked.

const SIGN_IN_METHODS = { GOOGLE: 'google', PASSWORD: 'password', OTP: 'otp', SIGNUP: 'signup' };

const hasPhone = (user) => !!(user && typeof user.phone === 'string' && user.phone.trim());

const userKeyOf = (user) => (user ? user._id || user.id || user.email || null : null);

const shouldShowPhonePrompt = ({ user, isBootstrapping, signInMethod, skippedFor } = {}) => {
  if (isBootstrapping || !user) return false;
  if (hasPhone(user)) return false;
  const viaGoogle = signInMethod
    ? signInMethod === SIGN_IN_METHODS.GOOGLE
    : user.authProvider === 'google';
  if (!viaGoogle) return false;
  if (skippedFor && skippedFor === userKeyOf(user)) return false;
  return true;
};

// Turns the country dial code + typed number into the E.164 string we save,
// or an error message. Mirrors the backend rule (PATCH /auth/me accepts
// +<country><number>, 7 to 15 digits in all) so users see the problem before
// the request; Indian numbers must be 10 digits starting with 6 to 9.
const formatPhoneForSave = (dial, mobile) => {
  const code = String(dial || '').replace(/\D/g, '');
  let digits = String(mobile || '').replace(/\D/g, '');
  // Forgive a pasted "91" or a trunk 0 in front of an Indian number.
  if (code === '91') {
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  }
  if (!digits) return { error: 'Enter your mobile number.' };
  if (code === '91' && !/^[6-9]\d{9}$/.test(digits)) {
    return { error: 'Enter a valid 10-digit Indian mobile number.' };
  }
  const full = `${code}${digits}`;
  if (!/^[1-9]\d{6,14}$/.test(full)) return { error: 'Enter a valid mobile number.' };
  return { phone: `+${full}` };
};

module.exports = { SIGN_IN_METHODS, hasPhone, userKeyOf, shouldShowPhonePrompt, formatPhoneForSave };
