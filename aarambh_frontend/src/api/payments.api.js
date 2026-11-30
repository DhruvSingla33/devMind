import apiClient from './client';

export const createPaymentOrder = (batchId) =>
  apiClient.post('/payments/orders', { batchId }).then((res) => res.data.data);

export const verifyPayment = (payload) =>
  apiClient.post('/payments/verify', payload).then((res) => res.data.data);

export const getMyPayments = () => apiClient.get('/payments/my').then((res) => res.data.data);
