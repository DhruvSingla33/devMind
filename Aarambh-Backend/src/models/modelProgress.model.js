import mongoose from 'mongoose';

/**
 * ModelProgress — one document per (user, interactive model/lab).
 *
 * `data` is the lab's own state blob (exactly what it keeps in its localStorage
 * namespace, e.g. { best: {...}, streak: 3 } for Diagnose the Patient). It is the
 * source of truth used to restore the lab UI on any device.
 *
 * The flat summary fields (stars, bestScore, completedCount, streak, lastPlayedAt)
 * are denormalized out of `data` so the admin dashboard, leaderboards and the
 * profile can query/aggregate without parsing the blob. They are merged
 * monotonically (never decrease) via the $max update operator — see
 * progress.controller.js — so a stale device can't wipe real progress.
 */
const modelProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // The model/lab id, matching modelsData.js ids / the HTML filename
    // (e.g. 'diagnose-the-patient', 'ecg', 'abg', 'cardiac-cycle', 'lung').
    modelId: {
      type: String,
      required: true,
      trim: true,
      maxlength: [80, 'modelId is too long'],
    },

    // Raw lab state (its localStorage namespace as JSON). Free-form on purpose
    // so a new lab needs no schema change.
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // --- Denormalized summary (monotonic) ---
    stars: { type: Number, default: 0, min: 0 },
    bestScore: { type: Number, default: 0, min: 0 },
    completedCount: { type: Number, default: 0, min: 0 },
    streak: { type: Number, default: 0, min: 0 },
    lastPlayedAt: { type: Date, default: null, index: true },

    // Bumped if the stored shape ever needs a migration.
    schemaVersion: { type: Number, default: 1 },
  },
  {
    timestamps: true,
  }
);

// One row per user per model → sync is a simple upsert on this pair.
modelProgressSchema.index({ userId: 1, modelId: 1 }, { unique: true });

export const ModelProgress = mongoose.model('ModelProgress', modelProgressSchema);
