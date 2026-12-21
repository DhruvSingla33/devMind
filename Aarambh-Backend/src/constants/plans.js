// Server-trusted Aarambh Pro pricing. The client only sends the plan key
// ('month' | 'year'); the amount always comes from here, never the request.
// Amounts are in paise and must stay in sync with the frontend PRICE map in
// aarambh_frontend/src/screens/models/modelsData.js.
export const PRO_PLANS = {
  month: { amount: 9900, label: 'monthly', durationMonths: 1 },
  half: { amount: 39900, label: 'half-yearly', durationMonths: 6 },
  year: { amount: 69900, label: 'yearly', durationMonths: 12 },
};

// Master switch for the whole complimentary signup trial feature. When false,
// no new account is granted a trial at signup and the POST /payments/pro/trial
// endpoint refuses to start one — the trial is fully disabled. The frontend has
// its own mirror of this flag (TRIAL_ENABLED in planStore.js); keep the two in
// sync. The schema fields, grantPro flip and admin-dashboard exclusion are left
// in place so flipping this (and the frontend flag) back to true fully restores
// the feature with no other changes.
export const TRIAL_ENABLED = false;

// New email/password accounts get a complimentary Aarambh Pro trial for this
// many days, granted once at signup (see auth.service.registerUser). The trial
// reuses the normal Pro mechanism (plan='pro' + planExpiresAt), so all Pro
// gating and the toJSON expiry-downgrade apply to it unchanged.
export const TRIAL_DAYS = 1;

// Expiry timestamp for a trial starting at `from` (defaults to now).
export const trialExpiry = (from = new Date()) =>
  new Date(from.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
