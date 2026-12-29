import Joi from 'joi';
import { OTP_PURPOSE, USER_TYPES, YEARS_OF_STUDY } from '../constants/app.constants.js';

export const signupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name must be at least 2 characters long',
    'any.required': 'Name is required',
  }),
  // Optional — the signup form no longer asks for class; still validated if sent.
  classLevel: Joi.string().valid('11th', '12th', 'dropper').messages({
    'any.only': 'Class must be one of 11th, 12th or Dropper',
  }),
  // E.164 international format: "+" then country code and number (7–15 digits
  // total). The frontend builds this from the country-code picker + national
  // number, so students from any country can register, not just +91.
  phone: Joi.string().trim().pattern(/^\+[1-9]\d{6,14}$/).required().messages({
    'string.pattern.base': 'Must be a valid phone number with country code',
    'any.required': 'Mobile number is required',
  }),
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Must be a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Password must be at least 6 characters long',
    'any.required': 'Password is required',
  }),
});

// Step 1 of signup (send OTP): name + phone + email only — the password is
// collected later, after the email is verified, so it isn't required here.
export const signupRequestSchema = signupSchema.fork(['password'], (schema) =>
  schema.optional()
);

// Step 2 (verify the emailed OTP before showing the password fields). Does not
// create anything — just confirms the code for this email.
export const signupVerifyOtpSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Must be a valid email address',
    'any.required': 'Email is required',
  }),
  otpCode: Joi.string().length(6).required().messages({
    'string.length': 'OTP must be a 6-digit code',
    'any.required': 'OTP code is required',
  }),
});

// Step 3 of signup: the full payload (now incl. password) plus the OTP, which
// creates the verified account.
export const signupVerifySchema = signupSchema.keys({
  otpCode: Joi.string().length(6).required().messages({
    'string.length': 'OTP must be a 6-digit code',
    'any.required': 'OTP code is required',
  }),
});

export const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required().messages({
    'any.required': 'Current password is required',
  }),
  newPassword: Joi.string().min(6).max(128).required().messages({
    'string.min': 'New password must be at least 6 characters long',
    'any.required': 'New password is required',
  }),
});

// Profile edit — every field optional, but at least one must be present so an
// empty PATCH is rejected.
export const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).messages({
    'string.min': 'Name must be at least 2 characters long',
  }),
  // Accept both the new E.164 international format (+<code><number>) and the
  // legacy bare 10-digit Indian number that existing accounts were stored with,
  // so older users editing their profile aren't rejected.
  phone: Joi.string().trim().pattern(/^(\+[1-9]\d{6,14}|[6-9]\d{9})$/).messages({
    'string.pattern.base': 'Must be a valid phone number with country code',
  }),
  classLevel: Joi.string().valid('11th', '12th', 'dropper').messages({
    'any.only': 'Class must be one of 11th, 12th or Dropper',
  }),
  targetExam: Joi.string().trim().allow('').max(60),
  targetYear: Joi.number().integer().min(2000).max(2100).allow(null),
  institute: Joi.string().trim().allow('').max(120),
  userType: Joi.string().valid(...Object.keys(USER_TYPES)).messages({
    'any.only': 'Choose what best describes you',
  }),
  country: Joi.string().trim().min(2).max(60).messages({
    'string.min': 'Choose your country',
  }),
  yearOfStudy: Joi.string().valid(...Object.keys(YEARS_OF_STUDY)).messages({
    'any.only': 'Choose your year of study',
  }),
})
  .min(1)
  .messages({ 'object.min': 'Provide at least one field to update' });

export const resetPasswordSchema = Joi.object({
  // Reset/set-up codes are emailed only, so the target must be an email address.
  target: Joi.string().trim().email().required().messages({
    'string.email': 'Must be a valid email address',
    'any.required': 'Email address is required',
  }),
  otpCode: Joi.string().length(6).required().messages({
    'string.length': 'OTP must be a 6-digit code',
    'any.required': 'OTP code is required',
  }),
  newPassword: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Password must be at least 6 characters long',
    'any.required': 'New password is required',
  }),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Must be a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

export const sendOtpSchema = Joi.object({
  target: Joi.string().trim().required().messages({
    'any.required': 'Phone number or email address is required',
  }),
  purpose: Joi.string()
    .valid(...Object.values(OTP_PURPOSE))
    .default(OTP_PURPOSE.LOGIN),
});

export const verifyOtpSchema = Joi.object({
  target: Joi.string().trim().required().messages({
    'any.required': 'Phone number or email address is required',
  }),
  otpCode: Joi.string().length(6).required().messages({
    'string.length': 'OTP must be a 6-digit code',
    'any.required': 'OTP code is required',
  }),
  purpose: Joi.string()
    .valid(...Object.values(OTP_PURPOSE))
    .default(OTP_PURPOSE.LOGIN),
  name: Joi.string().trim().allow(''),
  // Optional mobile captured at email-OTP registration so we store it too.
  phone: Joi.string().trim().allow('', null),
});

export const googleAuthSchema = Joi.object({
  idToken: Joi.string().required().messages({
    'any.required': 'Google ID token is required',
  }),
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'any.required': 'Refresh token is required',
  }),
});
