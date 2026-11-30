import crypto from 'crypto';
import Razorpay from 'razorpay';
import { envConfig } from '../config/env.config.js';
import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS } from '../constants/app.constants.js';

let client = null;

export const getRazorpay = () => {
  const { keyId, keySecret } = envConfig.razorpay;
  if (!keyId || !keySecret) {
    throw new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, 'Payment gateway is not configured');
  }
  if (!client) client = new Razorpay({ key_id: keyId, key_secret: keySecret });
  return client;
};

/** Fetches the full payment entity from Razorpay (method, payer, fees, …). */
export const fetchPayment = (paymentId) => getRazorpay().payments.fetch(paymentId);

const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/** Verifies the signature returned to the app by Razorpay Checkout. */
export const verifyPaymentSignature = (orderId, paymentId, signature) => {
  const expected = crypto
    .createHmac('sha256', envConfig.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
};

/** Verifies the X-Razorpay-Signature header on webhook calls (needs the raw body). */
export const verifyWebhookSignature = (rawBody, signature) => {
  const secret = envConfig.razorpay.webhookSecret;
  if (!secret || !signature || !Buffer.isBuffer(rawBody)) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
};
