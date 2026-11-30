import { useEffect, useState } from 'react';
import { getItem, setItem } from './modelsStore';

// Plan state shared by the landing page and the model viewer.
// There is no Pro subscription backend yet, so (as in the design) "Pro preview"
// and launch trials are stored on this device only. When the backend gains a
// plan field, read it from the auth user in isProUser() below.
let state = { proPreview: null, allowed: {} };
const listeners = new Set();
let loaded = false;

function emit(next) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

export function usePlanState() {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    if (!loaded) {
      loaded = true;
      getItem('proPreview', null).then((proPreview) => emit({ proPreview }));
    }
    return () => listeners.delete(setS);
  }, []);
  return s;
}

export const isProUser = (user, s) => user?.plan === 'pro' || !!s.proPreview;

export function turnOnProPreview(billingLabel) {
  const proPreview = { billing: billingLabel };
  setItem('proPreview', proPreview);
  emit({ proPreview });
}

export function clearProPreview() {
  setItem('proPreview', null);
  emit({ proPreview: null });
}

// Launch trial: unlocks a Pro model (or 'ecg-all') until the app reloads.
export function allowTrial(key) {
  emit({ allowed: { ...state.allowed, [key]: true } });
}
