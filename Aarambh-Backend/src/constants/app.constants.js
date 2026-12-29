/**
 * Enterprise Application Constants
 */

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
  MENTOR: 'mentor',
};

// "Complete your profile" details every student fills in after signing in.
// Keys are stored in the DB; labels are what the app and admin panel show.
export const USER_TYPES = {
  medical_student: 'Medical Student (MBBS/MD)',
  nursing_student: 'Nursing Student',
  doctor: 'Doctor / Medical Professional',
  allied_health: 'Allied Health Student',
  other: 'Other',
};

export const YEARS_OF_STUDY = {
  '1st': '1st Year',
  '2nd': '2nd Year',
  '3rd': '3rd Year',
  '4th': '4th Year',
  '5th': '5th Year',
  internship: 'Internship',
  postgraduate: 'Postgraduate',
  na: 'Not Applicable',
};

// A profile is complete once it has all of these (name is always set).
export const isProfileComplete = (u) =>
  !!(u && u.phone && u.userType && u.country && u.yearOfStudy);

export const AUTH_PROVIDERS = {
  LOCAL: 'local',
  GOOGLE: 'google',
  PHONE: 'phone',
};

export const OTP_PURPOSE = {
  SIGNUP: 'signup',
  LOGIN: 'login',
  VERIFICATION: 'verification',
  RESET_PASSWORD: 'reset_password',
};

export const CACHE = {
  DEFAULT_TTL_SECONDS: 300, // 5 minutes
  TEXTBOOKS_KEY: 'cache:textbooks:all',
  MENTORS_KEY: 'cache:mentors:all',
  PULSE_KEY: 'cache:pulse:today',
};

export const MESSAGES = {
  SUCCESS: 'Operation completed successfully',
  OTP_SENT: 'OTP sent successfully',
  OTP_VERIFIED: 'OTP verified successfully',
  LOGIN_SUCCESS: 'User logged in successfully',
  SIGNUP_SUCCESS: 'User registered successfully',
  UNAUTHORIZED: 'Unauthorized: Access token is missing or invalid',
  FORBIDDEN: 'Forbidden: Insufficient permissions',
  NOT_FOUND: 'Resource not found',
  DB_UNAVAILABLE: 'Database connection is not established. Please check your MongoDB server.',
};
