import express from 'express';
import {
  getDashboardSummary,
  getRecentTransactions,
} from '../controllers/dashboardController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.get('/summary', getDashboardSummary);
router.get('/recent-transactions', getRecentTransactions);

export default router;
