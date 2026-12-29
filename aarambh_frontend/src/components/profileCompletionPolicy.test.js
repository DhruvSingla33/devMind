// Run: npm test   (Node's built-in test runner — no extra deps)
//
// "Complete your profile" must show for every student missing a detail,
// whatever way they signed in, and never again once everything is saved.

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
  USER_TYPE_OPTIONS,
  YEAR_OPTIONS,
  isProfileComplete,
  shouldShowProfilePage,
  formatPhoneForSave,
  splitPhone,
  validateProfileForm,
} = require('./profileCompletionPolicy');

const complete = {
  _id: 'u1',
  role: 'student',
  name: 'Mukul Aggarwal',
  phone: '+918708320417',
  userType: 'medical_student',
  country: 'India',
  yearOfStudy: '2nd',
};
const show = (user, extra = {}) => shouldShowProfilePage({ user, isBootstrapping: false, ...extra });

describe('who sees the page', () => {
  test('new Google sign-up (only name + email) → shows', () => {
    assert.equal(show({ _id: 'g', role: 'student', name: 'A B', email: 'a@x.com', authProvider: 'google' }), true);
  });

  test('email/password user with phone but no academic details → shows', () => {
    assert.equal(show({ ...complete, authProvider: 'local', userType: undefined, country: undefined, yearOfStudy: undefined }), true);
  });

  test('phone-OTP user missing details → shows', () => {
    assert.equal(show({ ...complete, authProvider: 'phone', userType: undefined }), true);
  });

  test('any single missing field → shows', () => {
    for (const key of ['name', 'phone', 'userType', 'country', 'yearOfStudy']) {
      assert.equal(show({ ...complete, [key]: undefined }), true, `missing ${key}`);
      assert.equal(show({ ...complete, [key]: '' }), true, `empty ${key}`);
    }
  });

  test('whitespace-only values count as missing', () => {
    assert.equal(show({ ...complete, phone: '   ' }), true);
    assert.equal(show({ ...complete, country: ' ' }), true);
  });

  test('unknown option values count as missing', () => {
    assert.equal(show({ ...complete, userType: 'astronaut' }), true);
    assert.equal(show({ ...complete, yearOfStudy: '9th' }), true);
  });

  test('user with no role field is treated as a student', () => {
    const { role, ...noRole } = complete;
    assert.equal(show({ ...noRole, country: '' }), true);
  });
});

describe('who does not see it', () => {
  test('complete profile (any sign-in method) → never shows again', () => {
    for (const authProvider of ['local', 'google', 'phone']) {
      assert.equal(show({ ...complete, authProvider }), false, authProvider);
    }
  });

  test('legacy 10-digit phone without +91 still counts as filled', () => {
    assert.equal(show({ ...complete, phone: '8708320417' }), false);
  });

  test('admins and mentors are never asked', () => {
    assert.equal(show({ _id: 'a', role: 'admin', name: 'Admin' }), false);
    assert.equal(show({ _id: 'm', role: 'mentor', name: 'Mentor' }), false);
  });

  test('logged out, or session still loading', () => {
    assert.equal(show(null), false);
    assert.equal(shouldShowProfilePage({ user: { role: 'student' }, isBootstrapping: true }), false);
    assert.equal(shouldShowProfilePage(), false);
  });

  test('isProfileComplete agrees', () => {
    assert.equal(isProfileComplete(complete), true);
    assert.equal(isProfileComplete(null), false);
  });
});

describe('options match the screenshots', () => {
  test('describes-you options', () => {
    assert.deepEqual(USER_TYPE_OPTIONS.map((o) => o.label), [
      'Medical Student (MBBS/MD)', 'Nursing Student', 'Doctor / Medical Professional', 'Allied Health Student', 'Other',
    ]);
  });
  test('year options', () => {
    assert.deepEqual(YEAR_OPTIONS.map((o) => o.label), [
      '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Internship', 'Postgraduate', 'Not Applicable',
    ]);
  });
});

describe('validateProfileForm', () => {
  const good = { name: '  Mukul  ', dial: '91', mobile: '87083 20417', userType: 'doctor', country: 'India', yearOfStudy: 'na' };

  test('valid form → payload for PATCH /auth/me', () => {
    assert.deepEqual(validateProfileForm(good), {
      payload: { name: 'Mukul', phone: '+918708320417', userType: 'doctor', country: 'India', yearOfStudy: 'na' },
    });
  });

  test('mobile number is required', () => {
    assert.equal(validateProfileForm({ ...good, mobile: '' }).errors.phone, 'Enter your mobile number.');
  });

  test('each missing field gives its own error', () => {
    const { errors } = validateProfileForm({});
    assert.deepEqual(Object.keys(errors).sort(), ['country', 'name', 'phone', 'userType', 'yearOfStudy']);
  });

  test('one-letter name rejected', () => {
    assert.ok(validateProfileForm({ ...good, name: 'A' }).errors.name);
  });

  test('payload passes the backend validation rules', () => {
    const { payload } = validateProfileForm(good);
    assert.match(payload.phone, /^(\+[1-9]\d{6,14}|[6-9]\d{9})$/);
    assert.ok(payload.country.length >= 2 && payload.country.length <= 60);
  });
});

describe('formatPhoneForSave', () => {
  test('Indian numbers', () => {
    assert.deepEqual(formatPhoneForSave('91', '98765 43210'), { phone: '+919876543210' });
    assert.deepEqual(formatPhoneForSave('91', '+91 98765 43210'), { phone: '+919876543210' });
    assert.deepEqual(formatPhoneForSave('91', '09876543210'), { phone: '+919876543210' });
    for (const n of ['12345', '1234567890', '5876543210', '98765432101']) assert.ok(formatPhoneForSave('91', n).error, n);
  });
  test('other countries', () => {
    assert.deepEqual(formatPhoneForSave('44', '7911 123456'), { phone: '+447911123456' });
    assert.ok(formatPhoneForSave('44', '12').error);
    assert.ok(formatPhoneForSave('1', '1234567890123456').error);
  });
});

describe('splitPhone (prefill)', () => {
  const countries = [
    { iso: 'US', dial: '1' },
    { iso: 'IN', dial: '91' },
    { iso: 'AE', dial: '971' },
    { iso: 'GB', dial: '44' },
  ];
  test('E.164 numbers', () => {
    assert.deepEqual(splitPhone('+918708320417', countries), { iso: 'IN', national: '8708320417' });
    assert.deepEqual(splitPhone('+971501234567', countries), { iso: 'AE', national: '501234567' });
    assert.deepEqual(splitPhone('+14155552671', countries), { iso: 'US', national: '4155552671' });
  });
  test('legacy bare number → India', () => {
    assert.deepEqual(splitPhone('8708320417', countries), { iso: 'IN', national: '8708320417' });
  });
  test('missing phone → empty, default country', () => {
    assert.deepEqual(splitPhone(undefined, countries), { iso: 'IN', national: '' });
    assert.deepEqual(splitPhone('', countries), { iso: 'IN', national: '' });
  });
});
