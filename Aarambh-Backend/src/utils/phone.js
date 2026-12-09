// Phone numbers are stored in two shapes across the DB:
//   - new accounts: E.164, e.g. "+919876543210"
//   - legacy accounts: bare national digits, e.g. "9876543210"
// So a uniqueness check can't be a single exact-string match. phoneCandidates
// returns every stored shape that should be treated as "the same number", for
// use in a Mongo `{ phone: { $in: phoneCandidates(x) } }` query. No data is
// migrated — we just widen the lookup.
export const phoneCandidates = (phone) => {
  if (!phone) return [];
  const raw = String(phone).trim();
  const digits = raw.replace(/\D/g, '');
  const set = new Set();
  if (raw) set.add(raw); // exact as given, e.g. "+919876543210"
  if (digits) set.add(digits); // digits only, e.g. "919876543210"
  if (digits.length >= 10) set.add(digits.slice(-10)); // legacy bare 10-digit (India)
  return [...set];
};
