import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // What was bought: a batch enrollment or an Aarambh Pro subscription.
    type: { type: String, enum: ['batch', 'pro'], default: 'batch', index: true },
    // Set only for type 'batch'.
    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      index: true,
      required: function () {
        return this.type === 'batch';
      },
    },
    // Set only for type 'pro'.
    plan: { type: String, enum: ['month', 'half', 'year', null], default: null },
    // Coupon code applied to a 'pro' purchase (uppercased), null if none.
    coupon: { type: String, default: null },
    amount: { type: Number, required: true }, // in rupees
    currency: { type: String, default: 'INR' },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null },
    // Actual payment details reported by Razorpay (filled on verify/webhook).
    method: { type: String, default: null }, // upi | card | netbanking | wallet | emi
    email: { type: String, default: null }, // payer's email
    contact: { type: String, default: null }, // payer's phone
    vpa: { type: String, default: null }, // UPI id used, if method === 'upi'
    bank: { type: String, default: null }, // bank code, for netbanking
    wallet: { type: String, default: null }, // wallet name, if used
    cardId: { type: String, default: null }, // Razorpay card id, if method === 'card'
    fee: { type: Number, default: null }, // Razorpay fee charged, in paise
    tax: { type: Number, default: null }, // GST on the fee, in paise
    status: {
      type: String,
      enum: ['created', 'paid', 'failed'],
      default: 'created',
      index: true,
    },
    failureReason: { type: String, default: null },
    // Set when an abandoned-payment reminder email has been sent for this order,
    // so the scheduled job never emails the same user twice for one order.
    reminderSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, batch: 1, status: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
