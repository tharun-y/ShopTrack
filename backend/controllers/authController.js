import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import PendingUser from '../models/PendingUser.js';
import { sendTokenResponse } from '../middleware/authMiddleware.js';
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendPasswordChangedNotification,
} from '../services/emailService.js';

const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

/**
 * @desc    Register user (stores pending registration until email OTP is verified)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  try {
    const { name, email, password, shopName, shopType } = req.body;

    if (!name || !email || !password || !shopName) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and shop name are required',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if verified user already exists
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Generate 6-digit OTP
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Hash password before storing in PendingUser
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Send verification email first; do not report success or persist pending user if sending fails
    try {
      await sendVerificationEmail(normalizedEmail, name.trim(), otp);
    } catch (emailError) {
      console.error('Email sending failed during registration:', emailError.message);
      return res.status(502).json({
        success: false,
        message: 'Failed to send verification email. Please check your email address and try again.',
      });
    }

    // Store or update pending registration (User is only created once email is verified)
    await PendingUser.findOneAndUpdate(
      { email: normalizedEmail },
      {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        shopName: shopName.trim(),
        shopType: shopType?.trim() || '',
        emailVerificationOTP: otp,
        emailVerificationExpires: otpExpires,
        createdAt: new Date(),
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({
      success: true,
      message: 'Verification OTP sent to your email. Please verify your email to complete registration.',
      email: normalizedEmail,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error creating user account',
    });
  }
};

/**
 * @desc    Verify email and create user account
 * @route   POST /api/auth/verify-email
 * @access  Public
 */
export const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedOtp = otp.toString().trim();

    // Check if user is already registered and verified
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      if (existingUser.isEmailVerified) {
        return res.status(400).json({
          success: false,
          message: 'Email is already verified. Please login.',
        });
      }

      // Legacy unverified user fallback
      if (
        existingUser.emailVerificationOTP === normalizedOtp &&
        existingUser.emailVerificationExpires > Date.now()
      ) {
        existingUser.isEmailVerified = true;
        existingUser.emailVerificationOTP = undefined;
        existingUser.emailVerificationExpires = undefined;
        await existingUser.save();

        return res.status(200).json({
          success: true,
          message: 'Email verified successfully. You can now login.',
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    // Find pending registration with valid OTP
    const pendingUser = await PendingUser.findOne({
      email: normalizedEmail,
      emailVerificationOTP: normalizedOtp,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!pendingUser) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    // Create the verified User in MongoDB
    await User.create({
      name: pendingUser.name,
      email: pendingUser.email,
      password: pendingUser.password,
      shopName: pendingUser.shopName,
      shopType: pendingUser.shopType,
      isEmailVerified: true,
    });

    // Remove pending registration
    await PendingUser.deleteOne({ _id: pendingUser._id });

    res.status(200).json({
      success: true,
      message: 'Email verified and account created successfully. You can now login.',
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying email',
      error: error.message,
    });
  }
};

/**
 * @desc    Resend verification email
 * @route   POST /api/auth/resend-verification
 * @access  Public
 */
export const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified. Please login.',
      });
    }

    const pendingUser = await PendingUser.findOne({ email: normalizedEmail });
    const targetRecord = pendingUser || existingUser;

    if (!targetRecord) {
      return res.status(404).json({
        success: false,
        message: 'No pending registration found for this email. Please register first.',
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Send verification email first and fail loudly if it does not send
    try {
      await sendVerificationEmail(normalizedEmail, targetRecord.name, otp);
    } catch (emailError) {
      console.error('Resend verification email failed:', emailError.message);
      return res.status(502).json({
        success: false,
        message: 'Failed to send verification OTP. Please check your email address and try again.',
      });
    }

    targetRecord.emailVerificationOTP = otp;
    targetRecord.emailVerificationExpires = otpExpires;
    if (pendingUser) {
      pendingUser.createdAt = new Date();
    }
    await targetRecord.save();

    res.status(200).json({
      success: true,
      message: 'Verification OTP sent successfully. Please check your inbox.',
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending verification OTP',
      error: error.message,
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for verified user
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      // Check if user has a pending unverified registration
      const pendingUser = await PendingUser.findOne({ email: normalizedEmail });
      if (pendingUser && (await pendingUser.comparePassword(password))) {
        return res.status(403).json({
          success: false,
          message: 'Please verify your email to complete registration before logging in',
          requiresEmailVerification: true,
          email: normalizedEmail,
        });
      }

      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if password matches
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before logging in',
        requiresEmailVerification: true,
        email: normalizedEmail,
      });
    }

    // Send token response
    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: error.message,
    });
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        shopName: user.shopName,
        shopType: user.shopType,
        phone: user.phone,
        address: user.address,
        currency: user.currency,
        dateFormat: user.dateFormat,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user data',
      error: error.message,
    });
  }
};

/**
 * @desc    Logout user / clear cookie
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = async (req, res) => {
  try {
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error logging out',
      error: error.message,
    });
  }
};

/**
 * @desc    Forgot password
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Don't reveal whether user exists
      return res.status(200).json({
        success: true,
        message: 'If an account exists, a password reset OTP has been sent.',
      });
    }

    // Generate 6-digit OTP
    const otp = generateOTP();

    user.passwordResetOTP = otp;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // Send email
    try {
      await sendPasswordResetEmail(user.email, user.name, otp);
    } catch (emailError) {
      user.passwordResetOTP = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      
      return res.status(500).json({
        success: false,
        message: 'Error sending password reset OTP',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Password reset OTP sent successfully',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing password reset request',
      error: error.message,
    });
  }
};

/**
 * @desc    Reset password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    if (!email || !otp || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP and new password are required',
      });
    }

    // Find user with valid OTP
    const user = await User.findOne({
      email: email.toLowerCase(),
      passwordResetOTP: otp,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    // Set new password
    user.password = password;
    user.passwordResetOTP = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Send notification email
    try {
      await sendPasswordChangedNotification(user.email, user.name);
    } catch (emailError) {
      console.error('Password changed notification failed:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now login with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting password',
      error: error.message,
    });
  }
};

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check current password
    const isPasswordCorrect = await user.comparePassword(currentPassword);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Set new password
    user.password = newPassword;
    await user.save();

    // Send notification email
    try {
      await sendPasswordChangedNotification(user.email, user.name);
    } catch (emailError) {
      console.error('Password changed notification failed:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: error.message,
    });
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res) => {
  try {
    const { name, shopName, shopType, phone, address, currency, dateFormat } = req.body;

    const fieldsToUpdate = {};
    if (name !== undefined) fieldsToUpdate.name = name;
    if (shopName !== undefined) fieldsToUpdate.shopName = shopName;
    if (shopType !== undefined) fieldsToUpdate.shopType = shopType;
    if (phone !== undefined) fieldsToUpdate.phone = phone;
    if (address !== undefined) fieldsToUpdate.address = address;
    if (currency !== undefined) fieldsToUpdate.currency = currency;
    if (dateFormat !== undefined) fieldsToUpdate.dateFormat = dateFormat;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        shopName: user.shopName,
        shopType: user.shopType,
        phone: user.phone,
        address: user.address,
        currency: user.currency,
        dateFormat: user.dateFormat,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message,
    });
  }
};
