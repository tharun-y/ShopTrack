import express from 'express';
import { getSales, getSale, createSale, updateSale, deleteSale } from '../controllers/salesController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.route('/').get(getSales).post(createSale);
router.route('/:id').get(getSale).put(updateSale).delete(deleteSale);

export default router;
