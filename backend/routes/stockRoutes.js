import express from 'express';
import {
  getStockEntries,
  getStockEntry,
  createStockEntry,
  updateStockEntry,
  deleteStockEntry,
} from '../controllers/stockController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.route('/').get(getStockEntries).post(createStockEntry);
router.route('/:id').get(getStockEntry).put(updateStockEntry).delete(deleteStockEntry);

export default router;
