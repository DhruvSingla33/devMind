// Server-trusted Aarambh Pro pricing. The client only sends the plan key
// ('month' | 'year'); the amount always comes from here, never the request.
// Amounts are in paise and must stay in sync with the frontend PRICE map in
// aarambh_frontend/src/screens/models/modelsData.js.
export const PRO_PLANS = {
  month: { amount: 5900, label: 'monthly', durationMonths: 1 },
  year: { amount: 36400, label: 'yearly', durationMonths: 12 },
};

// New email/password accounts get a complimentary Aarambh Pro trial for this
// many days, granted once at signup (see auth.service.registerUser). The trial
// reuses the normal Pro mechanism (plan='pro' + planExpiresAt), so all Pro
// gating and the toJSON expiry-downgrade apply to it unchanged.
export const TRIAL_DAYS = 1;

// Expiry timestamp for a trial starting at `from` (defaults to now).
export const trialExpiry = (from = new Date()) =>
  new Date(from.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
