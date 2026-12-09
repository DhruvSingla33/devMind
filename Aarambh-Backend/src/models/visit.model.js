import mongoose from 'mongoose';

/**
 * One document per anonymous visitor (keyed by a client-generated visitorId
 * stored in the browser). It records when they first and last visited and how
 * many times. When that same browser later signs in or signs up, the tracking
 * ping carries the auth token and we stamp `user` + `convertedAt` — so a visit
 * with `user: null` is a visitor who browsed the site but never created an
 * account or logged in.
 */
const visitSchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true, unique: true, index: true },
    firstSeenAt: { type: Date, default: Date.now, index: true },
    lastSeenAt: { type: Date, default: Date.now, index: true },
    visits: { type: Number, default: 1 },
    lastPath: { type: String, default: '' },
    referrer: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    // Set once the visitor authenticates from this browser.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    convertedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Visit = mongoose.model('Visit', visitSchema);
