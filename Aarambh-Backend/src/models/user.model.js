import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES, AUTH_PROVIDERS, USER_TYPES, YEARS_OF_STUDY } from '../constants/app.constants.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address',
      ],
    },
    phone: {
      type: String,
      sparse: true,
      trim: true,
    },
    classLevel: {
      type: String,
      enum: ['11th', '12th', 'dropper'],
    },
    // Editable academic profile details shown on the student profile page.
    targetExam: {
      type: String,
      trim: true,
      maxlength: [60, 'Target exam cannot exceed 60 characters'],
      default: '',
    },
    targetYear: {
      type: Number,
      min: [2000, 'Target year looks invalid'],
      max: [2100, 'Target year looks invalid'],
      default: null,
    },
    institute: {
      type: String,
      trim: true,
      maxlength: [120, 'Institute name cannot exceed 120 characters'],
      default: '',
    },
    // "Complete your profile" details (asked once after sign-in, any method).
    userType: {
      type: String,
      enum: Object.keys(USER_TYPES),
    },
    country: {
      type: String,
      trim: true,
      maxlength: [60, 'Country cannot exceed 60 characters'],
    },
    yearOfStudy: {
      type: String,
      enum: Object.keys(YEARS_OF_STUDY),
    },
    // Set the first time the profile has every required detail; null = the app
    // still shows the "Complete your profile" page.
    profileCompletedAt: {
      type: Date,
      default: null,
    },
    password: {
      type: String,
      required: function () {
        return this.authProvider === AUTH_PROVIDERS.LOCAL;
      },
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.STUDENT,
    },
    avatar: {
      type: String,
      default: '',
    },
    authProvider: {
      type: String,
      enum: Object.values(AUTH_PROVIDERS),
      default: AUTH_PROVIDERS.LOCAL,
    },
    googleId: {
      type: String,
      sparse: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    // Timestamp of the user's most recent successful sign-in (password, Google
    // or OTP). Surfaced in the admin dashboard as "last login".
    lastLoginAt: {
      type: Date,
      default: null,
    },
    refreshToken: {
      type: String,
      select: false,
    },
    // Aarambh Pro subscription. `plan` is the source of truth; `planExpiresAt`
    // bounds it. Serialization (toJSON) downgrades an expired plan to 'free' so
    // clients that only check `user.plan === 'pro'` never see a stale Pro.
    plan: {
      type: String,
      enum: ['free', 'pro'],
      default: 'free',
    },
    planExpiresAt: {
      type: Date,
      default: null,
    },
    // Complimentary signup trial. `trialStartedAt` records when the 1-day Pro
    // trial was granted (null = user never got one). `isTrialPlan` is true while
    // the current Pro access comes from that trial rather than a payment; a
    // verified payment flips it to false (see grantPro). Clients use these to
    // show a "trial active / trial ended" banner and to tell trial Pro from paid
    // Pro. The trial itself is just plan='pro' + planExpiresAt, so expiry is
    // handled by the toJSON downgrade below like any other plan.
    trialStartedAt: {
      type: Date,
      default: null,
    },
    isTrialPlan: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.refreshToken;
        delete ret.__v;
        // Present an expired Pro plan as free without mutating stored data.
        if (ret.plan === 'pro' && ret.planExpiresAt && new Date(ret.planExpiresAt).getTime() < Date.now()) {
          ret.plan = 'free';
        }
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.isPasswordMatch = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

export const User = mongoose.model('User', userSchema);
