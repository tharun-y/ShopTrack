import express from 'express';
import {
  getProfitLossReport,
  getSalesReport,
  getExpensesReport,
  getCashFlowReport,
} from '../controllers/reportController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.get('/profit-loss', getProfitLossReport);
router.get('/sales', getSalesReport);
router.get('/expenses', getExpensesReport);
router.get('/cash-flow', getCashFlowReport);

export default router;
