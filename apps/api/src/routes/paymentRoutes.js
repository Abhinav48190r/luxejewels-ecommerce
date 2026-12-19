import { Router } from 'express';
import paymentController from '../controllers/paymentController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.post('/create', paymentLimiter, paymentController.createPayment);
router.post('/verify', paymentLimiter, paymentController.verifyPayment);
router.get('/status/:orderId', paymentController.getPaymentStatus);
router.post('/refund/:orderId', requireAdmin, paymentController.refundPayment);

export default router;
