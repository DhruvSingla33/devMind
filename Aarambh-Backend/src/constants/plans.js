// Server-trusted Aarambh Pro pricing. The client only sends the plan key
// ('month' | 'year'); the amount always comes from here, never the request.
// Amounts are in paise and must stay in sync with the frontend PRICE map in
// aarambh_frontend/src/screens/models/modelsData.js.
export const PRO_PLANS = {
  month: { amount: 14900, label: 'monthly', durationMonths: 1 },
  year: { amount: 69900, label: 'yearly', durationMonths: 12 },
};
