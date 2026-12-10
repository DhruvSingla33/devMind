import crypto from 'crypto';
import { Otp } from '../models/otp.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS, OTP_PURPOSE, AUTH_PROVIDERS } from '../constants/app.constants.js';
import { generateAccessToken, generateRefreshToken } from './jwt.service.js';
import { sendEmail, emailTemplates } from './email.service.js';
import { phoneCandidates } from '../utils/phone.js';

/**
 * Generate 6-digit numeric OTP
 */
const generate6DigitOtp = () => {
  return crypto.randomInt(100000, 999999).toString();
};

/**
 * Dev/localhost master OTP. The code "123456" is accepted everywhere an OTP is
 * verified (signup, login, password reset), so you can test the full flow
 * without a real email/SMS provider configured and without reading the server
 * log. Active only when NODE_ENV === 'development' (set in the local .env), so
 * it is a strict no-op on any deployed server — including one that forgot to
 * set NODE_ENV at all — where a genuine OTP is always required.
 * Override the code with the DEV_MASTER_OTP env var if needed.
 */
const DEV_MASTER_OTP = process.env.DEV_MASTER_OTP || '123456';
const isDevMasterOtp = (otpCode) =>
  process.env.NODE_ENV === 'development' && otpCode === DEV_MASTER_OTP;

/**
 * Send real SMS using Twilio, Fast2SMS, MSG91, or Console Fallback
 */
const sendRealSms = async (phoneNumber, otpCode) => {
  const message = `Your Aarambh verification code is ${otpCode}. Valid for 10 minutes. Do not share it with anyone.`;

  // 1. Twilio Integration (only when fully configured — a valid E.164 "From"
  // number is required, otherwise skip Twilio and use Fast2SMS below. This
  // keeps Fast2SMS as the active provider for India without a failed Twilio
  // call on every send when TWILIO_PHONE_NUMBER is unset/placeholder.)
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER?.startsWith('+')
  ) {
    try {
      const auth = Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString('base64');

      const params = new URLSearchParams({
        To: phoneNumber,
        From: process.env.TWILIO_PHONE_NUMBER || '',
        Body: message,
      });

      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params,
        }
      );

      const data = await response.json();
      if (!response.ok) {
        console.error('[Twilio Error]:', data.message || data);
      } else {
        console.log(`[Twilio SMS Sent Successfully] to ${phoneNumber}`);
        return true;
      }
    } catch (err) {
      console.error('[Twilio Service Exception]:', err.message);
    }
  }

  // 2. Fast2SMS / MSG91 Integration (If configured in .env)
  if (process.env.FAST2SMS_API_KEY) {
    try {
      const cleanPhone = phoneNumber.replace(/[^0-9]/g, '').slice(-10); // 10-digit Indian phone
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otpCode,
          numbers: cleanPhone,
        }),
      });
      const data = await response.json();
      if (data.return) {
        console.log(`[Fast2SMS Sent Successfully] to ${cleanPhone}`);
        return true;
      }
      console.error('[Fast2SMS Error]:', data.message || data);
    } catch (err) {
      console.error('[Fast2SMS Service Exception]:', err.message);
    }
  }

  // 3. Fallback for Development Mode (Logs OTP to Server Console)
  console.log(`====================================================`);
  console.log(`📱 [SMS OTP GATEWAY LOG]: Phone '${phoneNumber}' => OTP Code: [ ${otpCode} ]`);
  console.log(`   (To send real SMS to mobile, configure TWILIO or FAST2SMS keys in .env)`);
  console.log(`====================================================`);
  return false;
};

/**
 * Send real Email OTP using Resend
 */
const sendRealEmail = async (email, otpCode, purpose) => {
  const template = purpose === OTP_PURPOSE.RESET_PASSWORD
    ? emailTemplates.resetPassword(otpCode)
    : emailTemplates.otp(otpCode);

  const delivered = await sendEmail({ to: email, ...template });
  if (delivered) return true;

  // Fallback for Development Mode
  console.log(`====================================================`);
  console.log(`📧 [EMAIL OTP LOG]: Target '${email}' => OTP Code: [ ${otpCode} ]`);
  console.log(`   (To send real emails, configure RESEND_API_KEY in .env)`);
  console.log(`====================================================`);
  return false;
};

/**
 * Send OTP Service Endpoint
 */
export const sendOtpService = async ({ target, purpose = OTP_PURPOSE.LOGIN }) => {
  if (!target) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Phone number or email address is required');
  }

  const isEmail = target.includes('@');

  // OTP delivery is email-only. Password reset / set-up codes must go to an
  // email address — we never send them over SMS.
  if (!isEmail && purpose === OTP_PURPOSE.RESET_PASSWORD) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Password reset codes can only be sent to an email address.'
    );
  }

  const normalizedTarget = target.trim().toLowerCase();
  const otpCode = generate6DigitOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

  // Invalidate any active OTPs for this target
  await Otp.deleteMany({ phoneOrEmail: normalizedTarget, purpose });

  // Store new OTP in MongoDB
  await Otp.create({
    phoneOrEmail: normalizedTarget,
    otpCode,
    purpose,
    expiresAt,
  });

  let delivered = false;
  if (isEmail) {
    delivered = await sendRealEmail(normalizedTarget, otpCode, purpose);
  } else {
    delivered = await sendRealSms(normalizedTarget, otpCode);
  }

  return {
    message: delivered
      ? `OTP sent successfully to ${normalizedTarget}`
      : `OTP generated for ${normalizedTarget}. (In dev mode, check server terminal logs for OTP)`,
    expiresInMinutes: 10,
    // Return devOtp in response when running locally for easy testing without SMS gateway
    ...(process.env.NODE_ENV === 'development' && { devOtp: otpCode }),
  };
};

/**
 * Step 1 of password signup: email-OTP gate. Rejects early if the email or
 * phone already belongs to an account (so we don't email an OTP to someone who
 * is effectively already registered), then sends a signup-purpose OTP to the
 * email. The account itself is NOT created here — that happens only after the
 * OTP is verified (see assertSignupOtp + registerUser). This keeps existing
 * users untouched: login never depends on email verification.
 */
export const requestSignupOtpService = async ({ email, phone }) => {
  if (!email) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Email is required');
  }
  const normalizedEmail = email.trim().toLowerCase();

  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'User with this email address already exists');
  }
  if (phone) {
    // Match across stored formats (E.164 and legacy bare 10-digit).
    const existingPhone = await User.findOne({ phone: { $in: phoneCandidates(phone) } });
    if (existingPhone) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'User with this mobile number already exists');
    }
  }

  return sendOtpService({ target: normalizedEmail, purpose: OTP_PURPOSE.SIGNUP });
};

/**
 * Mid-step check: confirm the signup OTP for an email is valid, WITHOUT marking
 * it used — so the UI can verify the email, then still collect the password and
 * create the account (assertSignupOtp consumes it on that final call). Throws
 * on an invalid/expired code.
 */
export const peekSignupOtp = async ({ email, otpCode }) => {
  if (!email || !otpCode) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Email and OTP code are required');
  }
  const normalizedEmail = email.trim().toLowerCase();

  if (isDevMasterOtp(otpCode)) return true;

  const otpRecord = await Otp.findOne({
    phoneOrEmail: normalizedEmail,
    otpCode,
    purpose: OTP_PURPOSE.SIGNUP,
    isVerified: false,
  });

  if (!otpRecord) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired OTP code');
  }
  if (new Date() > otpRecord.expiresAt) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP code has expired');
  }
  return true;
};

/**
 * Final gate: verify the signup-purpose OTP for an email and mark it used.
 * Throws on an invalid/expired code. Does NOT create the user — the caller
 * (signupVerify controller) calls registerUser right after this passes.
 */
export const assertSignupOtp = async ({ email, otpCode }) => {
  if (!email || !otpCode) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Email and OTP code are required');
  }
  const normalizedEmail = email.trim().toLowerCase();

  if (isDevMasterOtp(otpCode)) return;

  const otpRecord = await Otp.findOne({
    phoneOrEmail: normalizedEmail,
    otpCode,
    purpose: OTP_PURPOSE.SIGNUP,
    isVerified: false,
  });

  if (!otpRecord) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired OTP code');
  }
  if (new Date() > otpRecord.expiresAt) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP code has expired');
  }

  otpRecord.isVerified = true;
  await otpRecord.save();
};

/**
 * Verify OTP Service Endpoint
 */
export const verifyOtpService = async ({ target, otpCode, purpose = OTP_PURPOSE.LOGIN, name, phone }) => {
  if (!target || !otpCode) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Target (phone/email) and OTP code are required');
  }

  const normalizedTarget = target.trim().toLowerCase();
  const isEmail = normalizedTarget.includes('@');

  const devBypass = isDevMasterOtp(otpCode);

  const otpRecord = await Otp.findOne({
    phoneOrEmail: normalizedTarget,
    otpCode,
    purpose,
    isVerified: false,
  });

  if (!devBypass) {
    if (!otpRecord) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired OTP code');
    }
    if (new Date() > otpRecord.expiresAt) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP code has expired');
    }
  }

  if (otpRecord) {
    otpRecord.isVerified = true;
    await otpRecord.save();
  }

  // Mobile captured alongside email-OTP registration (last 10 digits).
  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : '';

  // Find or create user
  const query = isEmail ? { email: normalizedTarget } : { phone: normalizedTarget };
  let user = await User.findOne(query).select('+refreshToken');

  if (!user) {
    user = new User({
      name: name || (isEmail ? normalizedTarget.split('@')[0] : `User_${normalizedTarget.slice(-4)}`),
      ...(isEmail ? { email: normalizedTarget, isEmailVerified: true } : { phone: normalizedTarget, isPhoneVerified: true }),
      // Store the mobile number given at email registration too.
      ...(isEmail && cleanPhone ? { phone: cleanPhone } : {}),
      authProvider: isEmail ? AUTH_PROVIDERS.LOCAL : AUTH_PROVIDERS.PHONE,
    });
  } else {
    if (isEmail) user.isEmailVerified = true;
    else user.isPhoneVerified = true;
    // Backfill the phone for an existing email user that doesn't have one yet.
    if (isEmail && cleanPhone && !user.phone) user.phone = cleanPhone;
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
 * Reset Password Service Endpoint
 * Verifies the reset_password OTP and sets a new password for an existing
 * user in one step (unlike verifyOtpService, this never creates a new user).
 */
export const resetPasswordService = async ({ target, otpCode, newPassword }) => {
  if (!target || !otpCode || !newPassword) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Target, OTP code and new password are all required');
  }

  const normalizedTarget = target.trim().toLowerCase();
  const isEmail = normalizedTarget.includes('@');

  const devBypass = isDevMasterOtp(otpCode);

  const otpRecord = await Otp.findOne({
    phoneOrEmail: normalizedTarget,
    otpCode,
    purpose: OTP_PURPOSE.RESET_PASSWORD,
    isVerified: false,
  });

  if (!devBypass) {
    if (!otpRecord) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired OTP code');
    }
    if (new Date() > otpRecord.expiresAt) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP code has expired');
    }
  }

  const query = isEmail ? { email: normalizedTarget } : { phone: normalizedTarget };
  const user = await User.findOne(query);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'No account found for this email or mobile number');
  }

  if (otpRecord) {
    otpRecord.isVerified = true;
    await otpRecord.save();
  }

  user.password = newPassword;
  await user.save();

  return { message: 'Password reset successfully. Please log in with your new password.' };
};
