import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/responseMapper.js';
import { HTTP_STATUS } from '../constants/app.constants.js';
import { ApiError } from '../utils/ApiError.js';
import { ModelProgress } from '../models/modelProgress.model.js';

// Guard against a runaway blob filling the DB (localStorage itself is ~5MB,
// but a lab's progress is tiny — a few KB at most).
const MAX_DATA_BYTES = 256 * 1024;

const clampNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/**
 * GET /progress
 * All of the signed-in user's model progress (for restoring on a new device,
 * profile totals, etc.).
 */
export const getMyProgress = asyncHandler(async (req, res) => {
  const rows = await ModelProgress.find({ userId: req.user._id }).sort({ lastPlayedAt: -1 });
  sendSuccess(res, HTTP_STATUS.OK, rows, 'Progress retrieved successfully');
});

/**
 * GET /progress/:modelId
 * One model's progress (null if the user has never played it).
 */
export const getModelProgress = asyncHandler(async (req, res) => {
  const row = await ModelProgress.findOne({
    userId: req.user._id,
    modelId: req.params.modelId,
  });
  sendSuccess(res, HTTP_STATUS.OK, row, 'Progress retrieved successfully');
});

/**
 * PUT /progress/:modelId
 * Upsert this model's progress with a monotonic merge: the `data` blob is
 * replaced (last write wins), while the summary numbers only ever move up
 * ($max), so a stale device can never roll back real progress.
 */
export const saveModelProgress = asyncHandler(async (req, res) => {
  const { modelId } = req.params;
  const { data, stars, bestScore, completedCount, streak } = req.body || {};

  if (data !== undefined && (typeof data !== 'object' || data === null || Array.isArray(data))) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'data must be an object');
  }
  if (data !== undefined && Buffer.byteLength(JSON.stringify(data), 'utf8') > MAX_DATA_BYTES) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Progress payload is too large');
  }

  const now = new Date();
  const update = {
    // Summary numbers climb only upward.
    $max: {
      stars: clampNumber(stars),
      bestScore: clampNumber(bestScore),
      completedCount: clampNumber(completedCount),
      streak: clampNumber(streak),
      lastPlayedAt: now,
    },
    // userId + modelId come from the filter automatically on insert.
    $set: { schemaVersion: 1 },
  };
  // Blob replaced only when the client actually sends one.
  if (data !== undefined) update.$set.data = data;

  const row = await ModelProgress.findOneAndUpdate(
    { userId: req.user._id, modelId },
    update,
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  sendSuccess(res, HTTP_STATUS.OK, row, 'Progress saved successfully');
});
