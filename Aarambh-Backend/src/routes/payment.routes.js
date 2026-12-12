import { Router } from 'express';
import {
  createOrder,
  createProOrder,
  startProTrial,
  verifyPayment,
  getMyPayments,
} from '../controllers/payment.controller.js';

// Mounted behind authenticateJWT in routes/client/index.js.
// The webhook route is registered separately in app.js because it needs the raw body.
const router = Router();

router.post('/orders', createOrder);
router.post('/pro/orders', createProOrder);
router.post('/pro/trial', startProTrial);
router.post('/verify', verifyPayment);
router.get('/my', getMyPayments);

export default router;
