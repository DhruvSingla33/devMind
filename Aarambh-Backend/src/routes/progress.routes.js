import { Router } from 'express';
import {
  getMyProgress,
  getModelProgress,
  saveModelProgress,
} from '../controllers/progress.controller.js';

// Mounted under /progress in routes/client/index.js, already behind
// checkDbConnection + authenticateJWT, so every handler has req.user.
const router = Router();

router.get('/', getMyProgress);
router.get('/:modelId', getModelProgress);
router.put('/:modelId', saveModelProgress);

export default router;
