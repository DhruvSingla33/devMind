import { Visit } from '../models/visit.model.js';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clampInt = (value, fallback, min, max) => {
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

/**
 * Record a visit. Upserts by visitorId: first time creates the row, later pings
 * bump lastSeenAt and the visit count. If `userId` is provided (the ping came
 * with a valid auth token) the visitor is marked converted.
 */
export const trackVisit = async ({ visitorId, path, referrer, userAgent, userId }) => {
  if (!visitorId || typeof visitorId !== 'string') return null;
  const id = visitorId.trim().slice(0, 100);
  if (!id) return null;

  const now = new Date();
  const update = {
    $set: { lastSeenAt: now, lastPath: (path || '').slice(0, 300) },
    $setOnInsert: {
      visitorId: id,
      firstSeenAt: now,
      referrer: (referrer || '').slice(0, 300),
      userAgent: (userAgent || '').slice(0, 300),
    },
    $inc: { visits: 1 },
  };
  if (userId) {
    // Mark converted the first time we see an authenticated ping for this
    // visitor; keep the original convertedAt on later logins.
    update.$set.user = userId;
    update.$setOnInsert.convertedAt = now;
    await Visit.updateOne(
      { visitorId: id, convertedAt: null },
      { $set: { convertedAt: now } }
    ).catch(() => {});
  }

  await Visit.updateOne({ visitorId: id }, update, { upsert: true });
  return true;
};

/**
 * Visitor summary for the dashboard overview: totals, how many never signed up
 * (user === null), conversions, and a 14-day new-visitor trend.
 */
export const getVisitorStats = async () => {
  const now = new Date();
  const [
    total,
    newToday,
    new7d,
    new30d,
    anonymousTotal,
    anonymousToday,
    anonymous7d,
    converted,
    seriesAgg,
  ] = await Promise.all([
    Visit.countDocuments({}),
    Visit.countDocuments({ firstSeenAt: { $gte: startOfToday() } }),
    Visit.countDocuments({ firstSeenAt: { $gte: daysAgo(7) } }),
    Visit.countDocuments({ firstSeenAt: { $gte: daysAgo(30) } }),
    Visit.countDocuments({ user: null }),
    Visit.countDocuments({ user: null, firstSeenAt: { $gte: startOfToday() } }),
    Visit.countDocuments({ user: null, firstSeenAt: { $gte: daysAgo(7) } }),
    Visit.countDocuments({ user: { $ne: null } }),
    Visit.aggregate([
      { $match: { firstSeenAt: { $gte: daysAgo(14) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$firstSeenAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const seriesMap = seriesAgg.reduce((acc, cur) => ({ ...acc, [cur._id]: cur.count }), {});
  const newVisitors14d = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    newVisitors14d.push({ date: key, count: seriesMap[key] || 0 });
  }

  return {
    total,
    newToday,
    new7d,
    new30d,
    anonymousTotal,
    anonymousToday,
    anonymous7d,
    converted,
    conversionRate: total ? Math.round((converted / total) * 1000) / 10 : 0, // %
    newVisitors14d,
  };
};

/**
 * Paginated, filterable visitor list for the dashboard's Visitors tab.
 *   converted = 'true' | 'false' ; search matches visitorId / path / UA.
 */
export const listVisitors = async (q = {}) => {
  const page = clampInt(q.page, 1, 1, 10_000);
  const limit = clampInt(q.limit, 20, 1, 100);

  const filter = {};
  if (q.converted === 'true') filter.user = { $ne: null };
  if (q.converted === 'false') filter.user = null;
  if (q.search && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [{ visitorId: rx }, { lastPath: rx }, { userAgent: rx }, { referrer: rx }];
  }
  if (q.from || q.to) {
    const range = {};
    if (q.from) { const f = new Date(q.from); if (!Number.isNaN(f.getTime())) range.$gte = f; }
    if (q.to) { const t = new Date(q.to); if (!Number.isNaN(t.getTime())) { t.setHours(23, 59, 59, 999); range.$lte = t; } }
    if (Object.keys(range).length) filter.firstSeenAt = range;
  }

  const [items, total] = await Promise.all([
    Visit.find(filter)
      .sort({ lastSeenAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email')
      .lean(),
    Visit.countDocuments(filter),
  ]);

  return { items, total, page, limit, pages: Math.max(Math.ceil(total / limit), 1) };
};
