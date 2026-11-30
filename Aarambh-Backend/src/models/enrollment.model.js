import mongoose from 'mongoose';
import { Batch } from './batch.model.js';

const enrollmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    source: { type: String, enum: ['free', 'paid'], required: true },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
  },
  { timestamps: true }
);

// One enrollment per user per batch.
enrollmentSchema.index({ user: 1, batch: 1 }, { unique: true });

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

/**
 * Creates the enrollment if missing and bumps the batch count only on first creation.
 * Returns true if a new enrollment was created.
 */
export const enrollUser = async ({ userId, batchId, source, paymentId = null }) => {
  const result = await Enrollment.updateOne(
    { user: userId, batch: batchId },
    { $setOnInsert: { user: userId, batch: batchId, source, payment: paymentId } },
    { upsert: true }
  ).catch((err) => {
    if (err.code === 11000) return { upsertedCount: 0 }; // concurrent duplicate
    throw err;
  });
  const created = result.upsertedCount > 0;
  if (created) {
    await Batch.findByIdAndUpdate(batchId, { $inc: { enrolledStudentsCount: 1 } });
  }
  return created;
};
