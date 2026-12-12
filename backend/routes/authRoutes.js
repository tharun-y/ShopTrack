import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  logout,
  getMe,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});

router.post('/register', authAttemptLimiter, register);
router.post('/login', authAttemptLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/verify-email', authAttemptLimiter, verifyEmail);
router.post('/resend-verification', authAttemptLimiter, resendVerification);
router.post('/forgot-password', authAttemptLimiter, forgotPassword);
router.post('/reset-password', authAttemptLimiter, resetPassword);
router.put('/change-password', protect, changePassword);
router.put('/profile', protect, updateProfile);

export default router;
