import express from 'express';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
} from '../controllers/productController.js';
import { protect, verifyEmailRequired } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, verifyEmailRequired);

router.route('/').get(getProducts).post(createProduct);
router.get('/categories/list', getCategories);
router.route('/:id').get(getProduct).put(updateProduct).delete(deleteProduct);

export default router;
