import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS, AUTH_PROVIDERS, isProfileComplete } from '../constants/app.constants.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from './jwt.service.js';
import { phoneCandidates } from '../utils/phone.js';
import { TRIAL_ENABLED, trialExpiry } from '../constants/plans.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Register user with Email & Password
 */
export const registerUser = async ({ name, email, phone, classLevel, password }) => {
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'User with this email address already exists');
  }

  const existingPhone = await User.findOne({ phone: { $in: phoneCandidates(phone) } });
  if (existingPhone) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'User with this mobile number already exists');
  }

  // Complimentary 1-day Aarambh Pro trial for this brand-new account, granted
  // only when the trial feature is switched on (TRIAL_ENABLED) and only on this
  // email/password path (Google/OTP signups never got it). The trial is just
  // the normal Pro mechanism with a 24h expiry, so all Pro gating works and it
  // auto-downgrades to free via the model's toJSON transform. When disabled,
  // the account is created as a plain free user with no trial fields.
  const trialStartedAt = new Date();
  const trialFields = TRIAL_ENABLED
    ? {
        plan: 'pro',
        planExpiresAt: trialExpiry(trialStartedAt),
        trialStartedAt,
        isTrialPlan: true,
      }
    : {};

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    classLevel,
    password,
    // Reached only after the signup email-OTP is verified (see
    // assertSignupOtp), so the email is confirmed at creation time.
    isEmailVerified: true,
    authProvider: AUTH_PROVIDERS.LOCAL,
    ...trialFields,
  });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return {
    user,
    accessToken,
    refreshToken,
  };
};

/**
 * Login user with Email & Password
 */
export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshToken');
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  if (user.authProvider === AUTH_PROVIDERS.GOOGLE && !user.password) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'This account was created using Google Sign-In. Please sign in with Google.'
    );
  }

  const isPasswordValid = await user.isPasswordMatch(password);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    user,
    accessToken,
    refreshToken,
  };
};

/**
 * Google OAuth Login or Register via ID Token
 */
export const googleAuthService = async ({ idToken }) => {
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID || undefined,
    });
    payload = ticket.getPayload();
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && idToken === 'MOCK_GOOGLE_ID_TOKEN') {
      payload = {
        sub: 'mock_google_123456789',
        email: 'mockuser@example.com',
        name: 'Mock Google User',
        picture: 'https://lh3.googleusercontent.com/a/default-user',
        email_verified: true,
      };
    } else {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid Google ID token');
    }
  }

  if (!payload || !payload.email) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid Google payload: Email missing');
  }

  let user = await User.findOne({
    $or: [{ email: payload.email.toLowerCase() }, { googleId: payload.sub }],
  }).select('+refreshToken');

  if (user) {
    if (!user.googleId) user.googleId = payload.sub;
    if (payload.picture && !user.avatar) user.avatar = payload.picture;
    user.isEmailVerified = payload.email_verified || true;
  } else {
    user = new User({
      name: payload.name || 'Google User',
      email: payload.email.toLowerCase(),
      authProvider: AUTH_PROVIDERS.GOOGLE,
      googleId: payload.sub,
      avatar: payload.picture || '',
      isEmailVerified: payload.email_verified || true,
    });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    user,
    accessToken,
    refreshToken,
  };
};

/**
 * Change Password (authenticated user, verifies their current password)
 */
export const changePasswordService = async ({ userId, oldPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  if (!user.password) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'This account has no password set (signed up via Google). Use Google Sign-In instead.'
    );
  }

  const isPasswordValid = await user.isPasswordMatch(oldPassword);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  return { message: 'Password changed successfully' };
};

/**
 * Update the signed-in user's editable profile details. Only whitelisted
 * fields are applied; phone uniqueness is enforced just like at signup.
 */
export const updateProfileService = async ({ userId, ...fields }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  const ALLOWED = [
    'name', 'phone', 'classLevel', 'targetExam', 'targetYear', 'institute',
    'userType', 'country', 'yearOfStudy',
  ];

  if (fields.phone && fields.phone !== user.phone) {
    const existingPhone = await User.findOne({
      phone: { $in: phoneCandidates(fields.phone) },
      _id: { $ne: userId },
    });
    if (existingPhone) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'User with this mobile number already exists');
    }
  }

  ALLOWED.forEach((key) => {
    if (fields[key] !== undefined) {
      user[key] = fields[key];
    }
  });

  // First time every "Complete your profile" detail is present, stamp it so the
  // app stops asking and the admin panel can tell complete from incomplete.
  if (!user.profileCompletedAt && isProfileComplete(user)) {
    user.profileCompletedAt = new Date();
  }

  await user.save();

  // Return the sanitized user (toJSON strips password/refreshToken).
  return { user: user.toJSON() };
};

/**
 * Refresh Access Token
 */
export const refreshTokensService = async ({ refreshToken }) => {
  const decoded = verifyRefreshToken(refreshToken);

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or revoked refresh token');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};
