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

// Launch trial: unlocks a Pro model (or 'ecg-all') until the app reloads.
export function allowTrial(key) {
  emit({ allowed: { ...state.allowed, [key]: true } });
}
