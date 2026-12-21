import apiClient from './client';

export const createPaymentOrder = (batchId) =>
  apiClient.post('/payments/orders', { batchId }).then((res) => res.data.data);

// plan: 'month' | 'half' | 'year' — Aarambh Pro subscription order.
// couponCode (optional): a promo code; the backend validates it and recomputes
// the amount, so an invalid code makes the request fail rather than overcharge.
export const createProOrder = (plan, couponCode) =>
  apiClient
    .post('/payments/pro/orders', { plan, ...(couponCode ? { couponCode } : {}) })
    .then((res) => res.data.data);

// Starts the one-time 1-day Aarambh Pro free trial for the signed-in user.
// Returns the updated user (now on the trial Pro plan).
export const startProTrial = () =>
  apiClient.post('/payments/pro/trial').then((res) => res.data.data);

export const verifyPayment = (payload) =>
  apiClient.post('/payments/verify', payload).then((res) => res.data.data);

export const getMyPayments = () => apiClient.get('/payments/my').then((res) => res.data.data);
