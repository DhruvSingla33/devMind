import { Router } from 'express';
import { recordVisit } from '../controllers/track.controller.js';

const router = Router();

/**
 * @swagger
 * /track/visit:
 *   post:
 *     summary: Record an (anonymous) site visit. Auth optional — a valid token marks the visitor converted.
 *     tags: [Tracking]
 */
router.post('/visit', recordVisit);

export default router;
