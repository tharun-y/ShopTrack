import express from 'express';
import {
  getPayments,
  getPayment,
  createPayment,
  deletePayment,
} from '../controllers/paymentController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.route('/').get(getPayments).post(createPayment);
router.route('/:id').get(getPayment).delete(deletePayment);

export default router;
