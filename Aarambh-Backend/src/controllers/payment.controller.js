import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/responseMapper.js';
import { HTTP_STATUS } from '../constants/app.constants.js';
import { ApiError } from '../utils/ApiError.js';
import { Batch } from '../models/batch.model.js';
import { Payment } from '../models/payment.model.js';
import { User } from '../models/user.model.js';
import { enrollUser } from '../models/enrollment.model.js';
import { PRO_PLANS, TRIAL_DAYS, TRIAL_ENABLED, trialExpiry } from '../constants/plans.js';
import { resolveCoupon } from '../constants/coupons.js';
import { envConfig } from '../config/env.config.js';
import { logger } from '../utils/logger.js';
import {
  getRazorpay,
  fetchPayment,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpay.service.js';

/** Pulls the storable payment details out of a Razorpay payment entity. */
const extractPaymentDetails = (entity) => {
  if (!entity) return {};
  return {
    method: entity.method ?? null,
    email: entity.email ?? null,
    contact: entity.contact ?? null,
    vpa: entity.vpa ?? null,
    bank: entity.bank ?? null,
    wallet: entity.wallet ?? null,
    cardId: entity.card_id ?? null,
    fee: entity.fee ?? null,
    tax: entity.tax ?? null,
  };
};

/**
 * Activates (or extends) the buyer's Aarambh Pro subscription. Any time left on
 * an existing plan is kept, so renewing early never loses days. Uses updateOne
 * so we don't trip the User's full-document validators (e.g. required password).
 */
const grantPro = async (payment) => {
  const months = PRO_PLANS[payment.plan]?.durationMonths ?? 1;
  const now = new Date();
  const user = await User.findById(payment.user).select('planExpiresAt');
  if (!user) return;
  const base = user.planExpiresAt && user.planExpiresAt > now ? new Date(user.planExpiresAt) : now;
  base.setMonth(base.getMonth() + months);
  // isTrialPlan:false — any remaining trial time is kept (via `base`), but this
  // is now a paid Pro, so clients stop showing the trial banner.
  await User.updateOne({ _id: payment.user }, { plan: 'pro', planExpiresAt: base, isTrialPlan: false });
};

/**
 * Marks a payment as paid and fulfils it (enroll in the batch, or grant Pro).
 * Fulfilment runs only once because the status guard makes the update atomic.
 * Safe to call from both /verify and the webhook (whichever arrives first wins).
 */
const markPaid = async (orderId, paymentId, signature = null, details = null) => {
  const payment = await Payment.findOneAndUpdate(
    { razorpayOrderId: orderId, status: { $ne: 'paid' } },
    {
      status: 'paid',
      razorpayPaymentId: paymentId,
      ...(signature && { razorpaySignature: signature }),
      ...(details && details),
      failureReason: null,
    },
    { new: true }
  );
  if (!payment) return null;
  if (payment.type === 'pro') {
    await grantPro(payment);
  } else {
    await enrollUser({
      userId: payment.user,
      batchId: payment.batch,
      source: 'paid',
      paymentId: payment._id,
    });
  }
  return payment;
};

export const hasPaidForBatch = (userId, batchId) =>
  Payment.exists({ user: userId, batch: batchId, status: 'paid' });

// POST /payments/orders  { batchId }
export const createOrder = asyncHandler(async (req, res) => {
  const { batchId } = req.body;
  if (!batchId) throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'batchId is required');

  const batch = await Batch.findById(batchId);
  if (!batch || !batch.isActive) throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
  if (!batch.price || batch.price <= 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'This batch is free, enroll directly');
  }
  if (await hasPaidForBatch(req.user._id, batch._id)) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'You have already purchased this batch');
  }

  // Amount always comes from the DB, never from the client. Razorpay wants paise.
  const amount = Math.round(batch.price * 100);
  const order = await getRazorpay().orders.create({
    amount,
    currency: 'INR',
    receipt: `rcpt_${Date.now()}`,
    notes: { userId: String(req.user._id), batchId: String(batch._id) },
  });

  await Payment.create({
    user: req.user._id,
    batch: batch._id,
    amount: batch.price, // stored in rupees (Razorpay order uses paise)
    currency: order.currency,
    razorpayOrderId: order.id,
  });

  sendCreated(
    res,
    {
      keyId: envConfig.razorpay.keyId, // public key for Checkout
      orderId: order.id,
      amount,
      currency: order.currency,
      batch: { id: batch._id, title: batch.title },
      prefill: { name: req.user.name, email: req.user.email, contact: req.user.phone },
    },
    'Order created'
  );
});

// POST /payments/pro/orders  { plan: 'month' | 'half' | 'year', couponCode?: string }
export const createProOrder = asyncHandler(async (req, res) => {
  const { plan, couponCode } = req.body;
  const planConfig = PRO_PLANS[plan];
  if (!planConfig) throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Choose a monthly, 6-month or yearly plan');

  // A coupon was typed: it must be a real code that applies to THIS plan, else
  // we reject rather than silently charging full price (so the buyer is never
  // surprised). resolveCoupon handles case/whitespace and the plan check.
  let coupon = null;
  if (couponCode && String(couponCode).trim()) {
    coupon = resolveCoupon(couponCode, plan);
    if (!coupon) throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'This code is not valid for the selected plan');
  }

  // Block only a *paid* active Pro. A user on the free signup trial is still
  // flagged plan:'pro', but they must be able to upgrade to a real plan — so
  // trial users (isTrialPlan) are allowed through to pay.
  if (
    req.user.plan === 'pro' &&
    !req.user.isTrialPlan &&
    req.user.planExpiresAt &&
    req.user.planExpiresAt > new Date()
  ) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'You are already on Aarambh Pro');
  }

  // Amount is read from the server-side plan config, never from the client, then
  // the coupon's flat discount is subtracted (floored at Razorpay's ₹1 minimum).
  const appliedCode = coupon ? String(couponCode).trim().toUpperCase() : null;
  const discount = coupon ? coupon.discountPaise : 0;
  const amount = Math.max(planConfig.amount - discount, 100);
  const order = await getRazorpay().orders.create({
    amount,
    currency: 'INR',
    receipt: `pro_${Date.now()}`,
    notes: { userId: String(req.user._id), plan, coupon: appliedCode || '' },
  });

  await Payment.create({
    user: req.user._id,
    type: 'pro',
    plan,
    coupon: appliedCode,
    amount: amount / 100, // stored in rupees (Razorpay order uses paise)
    currency: order.currency,
    razorpayOrderId: order.id,
  });

  sendCreated(
    res,
    {
      keyId: envConfig.razorpay.keyId, // public key for Checkout
      orderId: order.id,
      amount,
      currency: order.currency,
      description: `Aarambh Pro (${planConfig.label})`,
      prefill: { name: req.user.name, email: req.user.email, contact: req.user.phone },
    },
    'Order created'
  );
});

// POST /payments/pro/trial
// Starts the one-time complimentary Aarambh Pro trial for the signed-in user.
// Eligibility (enforced atomically in the update filter so it can't be claimed
// twice by racing requests): the user has never started a trial before
// (trialStartedAt is null) and is not currently on an active Pro plan. The
// trial reuses the normal Pro mechanism, so all gating and the toJSON expiry
// downgrade apply. New email/password signups already receive this trial at
// registration; this endpoint is for earlier accounts and other signup methods.
export const startProTrial = asyncHandler(async (req, res) => {
  // Feature off: no trial can be started. Mirrors the frontend hiding every
  // "start trial" affordance, and guards against a stale/direct client call.
  if (!TRIAL_ENABLED) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Free trial is not available');
  }

  const now = new Date();

  const updated = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      trialStartedAt: null,
      // Not currently an active Pro (free, or an already-expired Pro).
      $or: [{ plan: { $ne: 'pro' } }, { planExpiresAt: { $lte: now } }],
    },
    {
      plan: 'pro',
      planExpiresAt: trialExpiry(now),
      trialStartedAt: now,
      isTrialPlan: true,
    },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'Free trial is not available on this account'
    );
  }

  sendSuccess(
    res,
    HTTP_STATUS.OK,
    { user: updated.toJSON() },
    `Your ${TRIAL_DAYS}-day Aarambh Pro trial has started`
  );
});

// POST /payments/verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Missing payment fields');
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id });
  if (!payment) throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');

  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    if (payment.status !== 'paid') {
      payment.status = 'failed';
      payment.failureReason = 'Signature mismatch';
      await payment.save();
    }
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Payment verification failed');
  }

  // Pull the real payment details (method, payer, fees) from Razorpay. Best
  // effort: never block fulfilment if this read fails — the webhook also fills
  // them in as a backstop.
  let details = null;
  try {
    details = extractPaymentDetails(await fetchPayment(razorpay_payment_id));
  } catch (err) {
    logger.error(`Could not fetch Razorpay payment ${razorpay_payment_id}: ${err.message}`);
  }

  await markPaid(razorpay_order_id, razorpay_payment_id, razorpay_signature, details);

  if (payment.type === 'pro') {
    return sendSuccess(res, HTTP_STATUS.OK, { plan: 'pro' }, 'Payment verified, Aarambh Pro is active');
  }
  sendSuccess(
    res,
    HTTP_STATUS.OK,
    { batchId: payment.batch, enrolled: true },
    'Payment verified, enrolled successfully'
  );
});

// GET /payments/my
export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate('batch', 'title targetExam price bannerImageUrl')
    .sort({ createdAt: -1 });
  sendSuccess(res, HTTP_STATUS.OK, payments, 'Payments retrieved');
});

// POST /payments/webhook  (raw body, no JWT). Backup in case the app closes before /verify.
export const handleWebhook = async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  if (!verifyWebhookSignature(req.body, signature)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({ success: false, message: 'Invalid signature' });
  }

  try {
    const event = JSON.parse(req.body.toString('utf8'));
    const entity = event.payload?.payment?.entity;

    if ((event.event === 'payment.captured' || event.event === 'order.paid') && entity) {
      // The webhook entity already carries the full payment details.
      await markPaid(entity.order_id, entity.id, null, extractPaymentDetails(entity));
    } else if (event.event === 'payment.failed' && entity) {
      await Payment.updateOne(
        { razorpayOrderId: entity.order_id, status: 'created' },
        {
          status: 'failed',
          razorpayPaymentId: entity.id,
          ...extractPaymentDetails(entity),
          failureReason: entity.error_description || 'Payment failed',
        }
      );
    }
  } catch (err) {
    logger.error(`Razorpay webhook processing error: ${err.message}`);
  }
  // Always 200 once the signature is valid, so Razorpay stops retrying.
  return res.status(HTTP_STATUS.OK).json({ success: true });
};
