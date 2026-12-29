import { User } from '../models/user.model.js';
import { Payment } from '../models/payment.model.js';
import { TestAttempt } from '../models/testAttempt.model.js';
import { Enrollment } from '../models/enrollment.model.js';
import { Doubt } from '../models/doubt.model.js';
import { MentorBooking } from '../models/mentorBooking.model.js';
import { PracticeStreak } from '../models/streak.model.js';
import { ModelProgress } from '../models/modelProgress.model.js';
import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS, ROLES } from '../constants/app.constants.js';
import { getVisitorStats } from './visit.service.js';

/**
 * Admin dashboard read models. Everything here is read-only aggregation over
 * the existing collections (users + payments) for the super-admin dashboard.
 * Guarded upstream by admin-only RBAC (see routes/admin/index.js).
 */

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// Escape user-supplied text before using it in a case-insensitive RegExp so a
// search term like "a.b+c" can't act as a regular expression.
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Friendly names for the interactive models/labs (ids match modelsData.js in
// aarambh_frontend). Falls back to the raw id for anything not listed.
const MODEL_NAMES = {
  'cardiac-cycle': 'Cardiac Cycle Lab',
  'heart-sounds': 'Heart Murmur Lab',
  'diagnose-the-patient': 'Diagnose the Patient',
  ecg: 'ECG Lab',
  inguinal: 'Inguinal Canal 3D',
  'liver-usg': 'Liver USG Simulator',
  abg: 'ABG Lab',
  lung: 'Lung Sounds Lab',
  fetal: 'Fetal Circulation',
  ctg: 'CTG Lab',
  eye: 'Visual Pathway',
  nerve: 'Brachial Plexus',
  jvp: 'JVP Lab',
};
const modelName = (id) => MODEL_NAMES[id] || id;
const shapeModels = (rows) =>
  rows.map((m) => ({ modelId: m._id, name: modelName(m._id), users: m.users, plays: m.plays }));

// Cutoff date for a model-usage period filter (by lastPlayedAt). null = all time.
const modelCutoff = (period) => {
  const now = Date.now();
  if (period === 'today') {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (period === '7d') return new Date(now - 7 * 24 * 60 * 60 * 1000);
  if (period === '30d') return new Date(now - 30 * 24 * 60 * 60 * 1000);
  return null; // 'all'
};

/**
 * Most-used models for a time window (by lastPlayedAt), plus the models Pro
 * users played in that window. `users` = distinct users who played it in the
 * period; `plays` = total completions on those rows. period: today | 7d | 30d | all.
 */
export const getTopModels = async ({ period } = {}) => {
  const cutoff = modelCutoff(period);
  const match = cutoff ? { lastPlayedAt: { $gte: cutoff } } : {};
  const group = { _id: '$modelId', users: { $sum: 1 }, plays: { $sum: '$completedCount' } };
  const sort = { users: -1, plays: -1 };

  const proUserIds = await User.find({
    plan: 'pro',
    $or: [{ planExpiresAt: null }, { planExpiresAt: { $gt: new Date() } }],
  }).distinct('_id');

  const [topAgg, proAgg] = await Promise.all([
    ModelProgress.aggregate([{ $match: match }, { $group: group }, { $sort: sort }, { $limit: 8 }]),
    proUserIds.length
      ? ModelProgress.aggregate([
          { $match: { ...match, userId: { $in: proUserIds } } },
          { $group: group },
          { $sort: sort },
          { $limit: 8 },
        ])
      : [],
  ]);

  return { period: period || 'all', top: shapeModels(topAgg), proUsers: shapeModels(proAgg) };
};

const clampInt = (value, fallback, min, max) => {
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

// Turn optional from/to query params into a createdAt range filter. `to` is
// treated as inclusive of the whole day.
const dateRange = (from, to) => {
  if (!from && !to) return null;
  const range = {};
  if (from) {
    const f = new Date(from);
    if (!Number.isNaN(f.getTime())) range.$gte = f;
  }
  if (to) {
    const t = new Date(to);
    if (!Number.isNaN(t.getTime())) {
      t.setHours(23, 59, 59, 999);
      range.$lte = t;
    }
  }
  return Object.keys(range).length ? range : null;
};

/**
 * Top-of-dashboard summary: user counts, signups over time, Pro subscriptions,
 * and payment/revenue totals.
 */
export const getOverview = async () => {
  const now = new Date();

  const [
    totalUsers,
    students,
    admins,
    mentors,
    newToday,
    new7d,
    new30d,
    emailVerified,
    phoneVerified,
    byProvider,
    proActive,
    paidAgg,
    paidToday,
    paid7d,
    failedCount,
    pendingCount,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: ROLES.STUDENT }),
    User.countDocuments({ role: ROLES.ADMIN }),
    User.countDocuments({ role: ROLES.MENTOR }),
    User.countDocuments({ createdAt: { $gte: startOfToday() } }),
    User.countDocuments({ createdAt: { $gte: daysAgo(7) } }),
    User.countDocuments({ createdAt: { $gte: daysAgo(30) } }),
    User.countDocuments({ isEmailVerified: true }),
    User.countDocuments({ isPhoneVerified: true }),
    User.aggregate([{ $group: { _id: '$authProvider', count: { $sum: 1 } } }]),
    User.countDocuments({
      plan: 'pro',
      isTrialPlan: { $ne: true },
      $or: [{ planExpiresAt: null }, { planExpiresAt: { $gt: now } }],
    }),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, revenue: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.countDocuments({ status: 'paid', createdAt: { $gte: startOfToday() } }),
    Payment.countDocuments({ status: 'paid', createdAt: { $gte: daysAgo(7) } }),
    Payment.countDocuments({ status: 'failed' }),
    Payment.countDocuments({ status: 'created' }),
  ]);

  const revenue = paidAgg[0]?.revenue || 0;
  const paidCount = paidAgg[0]?.count || 0;

  // Second batch: active users, revenue split, engagement, and a signups trend.
  const [
    active7d,
    active30d,
    profilesCompleted,
    revenueByTypeAgg,
    testAttemptsTotal,
    testAttemptsCompleted,
    doubtsTotal,
    doubtsPending,
    doubtsResolved,
    enrollmentsTotal,
    enrollmentsPaid,
    mentorBookings,
    modelPlays,
    signupSeriesAgg,
  ] = await Promise.all([
    User.countDocuments({ lastLoginAt: { $gte: daysAgo(7) } }),
    User.countDocuments({ lastLoginAt: { $gte: daysAgo(30) } }),
    User.countDocuments({ role: ROLES.STUDENT, profileCompletedAt: { $ne: null } }),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$type', revenue: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    TestAttempt.countDocuments({}),
    TestAttempt.countDocuments({ status: 'completed' }),
    Doubt.countDocuments({}),
    Doubt.countDocuments({ status: 'PENDING' }),
    Doubt.countDocuments({ status: 'RESOLVED' }),
    Enrollment.countDocuments({}),
    Enrollment.countDocuments({ source: 'paid' }),
    MentorBooking.countDocuments({}),
    ModelProgress.countDocuments({}),
    // Daily new-signup counts for the last 14 days.
    User.aggregate([
      { $match: { createdAt: { $gte: daysAgo(14) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
  ]);

  const revenueByType = revenueByTypeAgg.reduce(
    (acc, cur) => ({ ...acc, [cur._id || 'unknown']: { revenue: cur.revenue, count: cur.count } }),
    {}
  );

  // Fill a continuous 14-day series (zeros for days with no signups) so the
  // dashboard can draw a gap-free bar chart.
  const seriesMap = signupSeriesAgg.reduce((acc, cur) => ({ ...acc, [cur._id]: cur.count }), {});
  const signups14d = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    signups14d.push({ date: key, count: seriesMap[key] || 0 });
  }

  const visitors = await getVisitorStats();
  // Default to all-time on the overview; the dashboard can re-query by period
  // via GET /admin/dashboard/models?period=today|7d|30d|all.
  const models = await getTopModels({ period: 'all' });

  return {
    users: {
      total: totalUsers,
      students,
      admins,
      mentors,
      proActive,
      free: Math.max(totalUsers - proActive, 0),
      newToday,
      new7d,
      new30d,
      active7d,
      active30d,
      emailVerified,
      phoneVerified,
      profilesCompleted,
      byProvider: byProvider.reduce(
        (acc, cur) => ({ ...acc, [cur._id || 'unknown']: cur.count }),
        {}
      ),
    },
    payments: {
      totalRevenue: revenue,
      paidCount,
      paidToday,
      paid7d,
      failedCount,
      pendingCount,
      revenueByType,
    },
    engagement: {
      testAttemptsTotal,
      testAttemptsCompleted,
      doubtsTotal,
      doubtsPending,
      doubtsResolved,
      enrollmentsTotal,
      enrollmentsPaid,
      mentorBookings,
      modelPlays,
    },
    signups14d,
    visitors,
    models,
    generatedAt: now,
  };
};

/**
 * Full activity profile for one user: their account, payments, enrollments,
 * practice/engagement counts and streak. Powers the "View" drawer in the
 * dashboard's user list.
 */
export const getUserDetail = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  const [payments, enrollments, testAttempts, testCompleted, doubts, bookings, modelPlays, streak] =
    await Promise.all([
      Payment.find({ user: userId }).sort({ createdAt: -1 }).limit(25).populate('batch', 'title').lean(),
      Enrollment.find({ user: userId }).sort({ createdAt: -1 }).limit(25).populate('batch', 'title').lean(),
      TestAttempt.countDocuments({ user: userId }),
      TestAttempt.countDocuments({ user: userId, status: 'completed' }),
      Doubt.countDocuments({ user: userId }),
      MentorBooking.countDocuments({ user: userId }),
      ModelProgress.countDocuments({ user: userId }),
      PracticeStreak.findOne({ userId }).lean(),
    ]);

  const totalPaid = payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return {
    user,
    totals: {
      totalPaid,
      payments: payments.length,
      enrollments: enrollments.length,
      testAttempts,
      testCompleted,
      doubts,
      bookings,
      modelPlays,
    },
    streak: streak
      ? {
          current: streak.currentStreakDays || 0,
          lastPracticed: streak.lastPracticedDate || null,
          todayMcqCount: streak.todayMcqCount || 0,
        }
      : null,
    payments,
    enrollments,
  };
};

/**
 * Paginated, filterable user list. Password and refreshToken are `select:false`
 * on the schema, so a plain find never returns them.
 */
export const listUsers = async (q = {}) => {
  const page = clampInt(q.page, 1, 1, 10_000);
  const limit = clampInt(q.limit, 20, 1, 100);

  const filter = {};
  if (q.search && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (q.role) filter.role = q.role;
  if (q.plan) filter.plan = q.plan;
  if (q.authProvider) filter.authProvider = q.authProvider;
  if (q.userType) filter.userType = q.userType;
  if (q.yearOfStudy) filter.yearOfStudy = q.yearOfStudy;
  if (q.profile === 'complete') filter.profileCompletedAt = { $ne: null };
  if (q.profile === 'incomplete') filter.profileCompletedAt = null;
  if (q.verified === 'true') filter.isEmailVerified = true;
  if (q.verified === 'false') filter.isEmailVerified = false;

  const range = dateRange(q.from, q.to);
  if (range) filter.createdAt = range;

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return { items, total, page, limit, pages: Math.max(Math.ceil(total / limit), 1) };
};

/**
 * Paginated, filterable payment list with the payer joined in. Also returns the
 * summed revenue for the current filter (paid rows only).
 */
export const listPayments = async (q = {}) => {
  const page = clampInt(q.page, 1, 1, 10_000);
  const limit = clampInt(q.limit, 20, 1, 100);

  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.type) filter.type = q.type;
  if (q.method) filter.method = q.method;
  if (q.search && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [
      { email: rx },
      { contact: rx },
      { razorpayOrderId: rx },
      { razorpayPaymentId: rx },
    ];
  }

  const range = dateRange(q.from, q.to);
  if (range) filter.createdAt = range;

  const [items, total, revAgg] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email phone')
      .populate('batch', 'title')
      .lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: { ...filter, status: 'paid' } },
      { $group: { _id: null, sum: { $sum: '$amount' } } },
    ]),
  ]);

  return {
    items,
    total,
    page,
    limit,
    pages: Math.max(Math.ceil(total / limit), 1),
    filteredRevenue: revAgg[0]?.sum || 0,
  };
};
