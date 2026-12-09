import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/responseMapper.js';
import { HTTP_STATUS, MESSAGES } from '../constants/app.constants.js';
import {
  registerUser,
  loginUser,
  googleAuthService,
  changePasswordService,
  refreshTokensService,
  updateProfileService,
} from '../services/auth.service.js';
import {
  sendOtpService,
  verifyOtpService,
  resetPasswordService,
  requestSignupOtpService,
  peekSignupOtp,
  assertSignupOtp,
} from '../services/otp.service.js';

// Step 1: validate the signup details, ensure the email/phone are free, and
// email a verification OTP. No account is created yet.
export const signup = asyncHandler(async (req, res) => {
  const result = await requestSignupOtpService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, 'Verification OTP sent to your email');
});

// Step 2: confirm the emailed OTP (without consuming it) so the client can then
// collect the password. No account is created here.
export const signupVerifyOtp = asyncHandler(async (req, res) => {
  await peekSignupOtp(req.body);
  sendSuccess(res, HTTP_STATUS.OK, { verified: true }, 'Email verified');
});

// Step 3: verify the signup OTP, then create the (email-verified) account and
// return session tokens.
export const signupVerify = asyncHandler(async (req, res) => {
  await assertSignupOtp({ email: req.body.email, otpCode: req.body.otpCode });
  const result = await registerUser(req.body);
  sendCreated(res, result, MESSAGES.SIGNUP_SUCCESS);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, MESSAGES.LOGIN_SUCCESS);
});

export const googleAuth = asyncHandler(async (req, res) => {
  const result = await googleAuthService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, 'Google authentication successful');
});

export const sendOtp = asyncHandler(async (req, res) => {
  const result = await sendOtpService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, MESSAGES.OTP_SENT);
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const result = await verifyOtpService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, MESSAGES.OTP_VERIFIED);
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await changePasswordService({ userId: req.user._id, ...req.body });
  sendSuccess(res, HTTP_STATUS.OK, result, 'Password changed successfully');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, 'Password reset successful');
});

export const refreshToken = asyncHandler(async (req, res) => {
  const result = await refreshTokensService(req.body);
  sendSuccess(res, HTTP_STATUS.OK, result, 'Tokens refreshed successfully');
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, HTTP_STATUS.OK, { user: req.user }, 'Current user profile fetched successfully');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const result = await updateProfileService({ userId: req.user._id, ...req.body });
  sendSuccess(res, HTTP_STATUS.OK, result, 'Profile updated successfully');
});
