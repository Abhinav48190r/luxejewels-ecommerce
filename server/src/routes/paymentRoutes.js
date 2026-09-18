import { Router } from 'express';
import paymentController from '../controllers/paymentController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/create', paymentController.createPayment);
router.post('/verify', paymentController.verifyPayment);
router.get('/status/:orderId', paymentController.getPaymentStatus);
router.post('/refund/:orderId', requireAdmin, paymentController.refundPayment);

export default router;
