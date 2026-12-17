import express from 'express';
import {
  getProcessingBatches,
  createProcessingBatch,
  deleteProcessingBatch,
} from '../controllers/processingController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.route('/').get(getProcessingBatches).post(createProcessingBatch);
router.route('/:id').delete(deleteProcessingBatch);

export default router;
