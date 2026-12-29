// Rules for the "Complete your profile" page (CompleteProfileScreen).
// Kept free of React/RN imports so `npm test` can run it under plain Node.
//
// Every student is asked for these details once, whatever way they signed in
// (email + password, Google or OTP). The page stays until all are filled in.
// Keys must match Aarambh-Backend src/constants/app.constants.js
// (USER_TYPES, YEARS_OF_STUDY, isProfileComplete).

const USER_TYPE_OPTIONS = [
  { value: 'medical_student', label: 'Medical Student (MBBS/MD)' },
  { value: 'nursing_student', label: 'Nursing Student' },
  { value: 'doctor', label: 'Doctor / Medical Professional' },
  { value: 'allied_health', label: 'Allied Health Student' },
  { value: 'other', label: 'Other' },
];

const YEAR_OPTIONS = [
  { value: '1st', label: '1st Year' },
  { value: '2nd', label: '2nd Year' },
  { value: '3rd', label: '3rd Year' },
  { value: '4th', label: '4th Year' },
  { value: '5th', label: '5th Year' },
  { value: 'internship', label: 'Internship' },
  { value: 'postgraduate', label: 'Postgraduate' },
  { value: 'na', label: 'Not Applicable' },
];

const filled = (v) => typeof v === 'string' && v.trim().length > 0;

const isProfileComplete = (user) =>
  !!user &&
  filled(user.name) &&
  filled(user.phone) &&
  USER_TYPE_OPTIONS.some((o) => o.value === user.userType) &&
  filled(user.country) &&
  YEAR_OPTIONS.some((o) => o.value === user.yearOfStudy);

// Only students fill this in; admins and mentors are never asked.
const shouldShowProfilePage = ({ user, isBootstrapping } = {}) => {
  if (isBootstrapping || !user) return false;
  if (user.role && user.role !== 'student') return false;
  return !isProfileComplete(user);
};

// Turns the country dial code + typed number into the E.164 string we save,
// or an error message. Mirrors the backend rule (PATCH /auth/me accepts
// +<country><number>, 7 to 15 digits in all); Indian numbers must be 10 digits
// starting with 6 to 9.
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

// Splits a stored phone into { iso, national } to prefill the phone field.
// Handles E.164 ("+919876543210") and legacy bare Indian numbers ("9876543210").
// `countries` is the [{ iso, dial }] list; the longest matching dial code wins.
const splitPhone = (phone, countries, fallbackIso = 'IN') => {
  const raw = String(phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return { iso: fallbackIso, national: '' };
  if (!raw.startsWith('+')) return { iso: fallbackIso, national: digits };
  let best = null;
  for (const c of countries || []) {
    if (digits.startsWith(c.dial) && (!best || c.dial.length > best.dial.length)) best = c;
  }
  return best ? { iso: best.iso, national: digits.slice(best.dial.length) } : { iso: fallbackIso, national: digits };
};

// Validates the whole form. Returns { payload } ready for PATCH /auth/me, or
// { errors } keyed by field.
const validateProfileForm = ({ name, dial, mobile, userType, country, yearOfStudy } = {}) => {
  const errors = {};
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) errors.name = 'Enter your full name.';
  const phone = formatPhoneForSave(dial, mobile);
  if (phone.error) errors.phone = phone.error;
  if (!USER_TYPE_OPTIONS.some((o) => o.value === userType)) errors.userType = 'Choose what best describes you.';
  if (!filled(country)) errors.country = 'Choose your country.';
  if (!YEAR_OPTIONS.some((o) => o.value === yearOfStudy)) errors.yearOfStudy = 'Choose your year of study.';
  if (Object.keys(errors).length) return { errors };
  return {
    payload: { name: cleanName, phone: phone.phone, userType, country: country.trim(), yearOfStudy },
  };
};

module.exports = {
  USER_TYPE_OPTIONS,
  YEAR_OPTIONS,
  isProfileComplete,
  shouldShowProfilePage,
  formatPhoneForSave,
  splitPhone,
  validateProfileForm,
};
