import { useEffect, useState } from 'react';

// Plan state shared by the landing page and the model viewer.
// Pro status is owned by the backend (user.plan === 'pro', set after a verified
// Razorpay payment). This store only tracks the launch "try it free" trials,
// which unlock a Pro model (or 'ecg-all') until the app reloads.
let state = { allowed: {} };
const listeners = new Set();

function emit(next) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

export function usePlanState() {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    return () => listeners.delete(setS);
  }, []);
  return s;
}

export const isProUser = (user) => user?.plan === 'pro';

// Master switch for the complimentary signup-trial feature on the client. When
// false, every trial affordance disappears: no "start free trial" buttons, no
// trial banner/marquee, no "trial active/ended" states, and the landing page
// behaves exactly as it did before trials existed. Must stay in sync with the
// backend flag (TRIAL_ENABLED in Aarambh-Backend/src/constants/plans.js) — the
// backend is what actually grants/denies a trial; this just hides the UI. Flip
// both to true to bring the whole feature back with no other changes.
export const TRIAL_ENABLED = false;

// Signup trial status, derived from the server-owned user fields
// (isTrialPlan + planExpiresAt; plan is downgraded to 'free' by the backend's
// toJSON once the trial lapses). Returns:
//   isTrial  - this account was given the 1-day signup trial
//   active   - trial Pro is currently unlocked (show "trial active" banner)
//   expired  - trial was given but has run out (show "upgrade" nudge)
//   msRemaining - time left while active (0 once expired)
// A verified payment clears isTrialPlan on the backend, so paid users return
// { isTrial: false, ... } and see no trial banner.
export function trialInfo(user) {
  // Feature off, or this account was never on a trial → no trial UI at all.
  if (!TRIAL_ENABLED || !user?.isTrialPlan) {
    return { isTrial: false, active: false, expired: false, msRemaining: 0 };
  }
  const expiresAt = user.planExpiresAt ? new Date(user.planExpiresAt).getTime() : 0;
  const msRemaining = expiresAt - Date.now();
  const active = user.plan === 'pro' && msRemaining > 0;
  return {
    isTrial: true,
    active,
    expired: !active,
    msRemaining: active ? msRemaining : 0,
  };
}

// "6h 12m" / "48m" / "<1m" — compact countdown for the trial banner.
export function formatRemaining(ms) {
  const mins = Math.max(0, Math.floor(ms / 60000));
  if (mins < 1) return '<1m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// Launch trial: unlocks a Pro model (or 'ecg-all') until the app reloads.
export function allowTrial(key) {
  emit({ allowed: { ...state.allowed, [key]: true } });
}

// One-shot "resume payment after signup" flag. Set when a logged-out visitor
// taps "Upgrade to Pro" — we send them to the real Signup screen, and signing
// up swaps the whole nav stack (dropping any in-memory continuation). The
// freshly-mounted landing screen reads this once on focus and opens the
// payment sheet, so the flow stays: sign up → pay.
// Holds the in-progress upgrade across the signup nav-swap: null when none,
// otherwise { billing, coupon } so the chosen plan and any applied coupon the
// visitor set BEFORE logging in are restored and the pay sheet reopens exactly
// where they left off. It's a module variable (not component state), so it
// survives the whole nav stack being replaced at signup.
let pendingUpgrade = null;
export function setPendingUpgrade(payload = {}) {
  pendingUpgrade = { billing: payload.billing || null, coupon: payload.coupon || null };
}
export function consumePendingUpgrade() {
  if (!pendingUpgrade) return null;
  const p = pendingUpgrade;
  pendingUpgrade = null;
  return p;
}

// Sibling of pendingUpgrade, set when a logged-out visitor taps "Start free
// trial": after they sign up, the landing screen auto-starts the 1-day trial
// instead of opening payment. The two are mutually exclusive — only one is
// ever set, by whichever button the visitor tapped.
let pendingTrial = false;
export function setPendingTrial() {
  pendingTrial = true;
}
export function consumePendingTrial() {
  if (!pendingTrial) return false;
  pendingTrial = false;
  return true;
}
