// Server-trusted coupon definitions. `discountPaise` is a flat amount off (in
// paise, like PRO_PLANS.amount); `plans` lists which PRO_PLANS keys the code is
// valid for. The client has a display-only mirror (COUPONS in
// aarambh_frontend/src/screens/models/modelsData.js) — keep the two in sync, but
// the amount charged is always recomputed here, never trusted from the request.
export const COUPONS = {
  NEWYEAR2027: { discountPaise: 20000, plans: ['year'], label: '₹200 off' },
};

// Resolve a coupon for a given plan key. Returns the coupon config when the code
// exists and applies to that plan, otherwise null (treated as "no discount").
// Case/space-insensitive so 'newyear2027' and ' NEWYEAR2027 ' both work.
export const resolveCoupon = (code, planKey) => {
  if (!code) return null;
  const coupon = COUPONS[String(code).trim().toUpperCase()];
  if (!coupon) return null;
  if (!coupon.plans.includes(planKey)) return null;
  return coupon;
};
