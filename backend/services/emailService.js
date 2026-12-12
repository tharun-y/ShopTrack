import axios from 'axios';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

/**
 * Send email using Brevo API
 * @param {Object} emailData - Email configuration object
 */
const sendEmail = async (emailData) => {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
    throw new Error('Email service is not configured (missing Brevo API key or sender email)');
  }

  try {
    const response = await axios.post(BREVO_API_URL, emailData, {
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
    return { success: true, messageId: response.data.messageId };
  } catch (error) {
    const apiError = error.response?.data?.message || error.message;
    console.error('Brevo email error:', error.response?.data || error.message);
    throw new Error(`Failed to send email: ${apiError}`);
  }
};

/**
 * Send email verification OTP
 * @param {String} email - Recipient email
 * @param {String} name - Recipient name
 * @param {String} otp - 6-digit OTP
 */
export const sendVerificationEmail = async (email, name, otp) => {
  const emailData = {
    sender: {
      name: process.env.BREVO_SENDER_NAME,
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: [
      {
        email: email,
        name: name,
      },
    ],
    subject: 'Verify Your ShopTrack Account',
    htmlContent: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #202939; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #172B4D; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #FFFFFF; padding: 40px; border: 1px solid #E5E7EB; border-top: none; }
          .otp-box { background: #F7F8FA; border: 2px dashed #172B4D; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
          .otp { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #172B4D; }
          .footer { text-align: center; padding: 20px; color: #667085; font-size: 12px; }
          .warning { background: #FEF3C7; border-left: 4px solid #D97706; padding: 12px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">ShopTrack</h1>
            <p style="margin: 10px 0 0 0;">Shop Finance Management</p>
          </div>
          <div class="content">
            <h2>Welcome to ShopTrack, ${name}!</h2>
            <p>Thank you for registering with ShopTrack. To complete your registration and start managing your shop finances, please verify your email address using the OTP below.</p>
            <div class="otp-box">
              <p style="margin: 0 0 10px 0; color: #667085; font-size: 14px;">Your Verification Code</p>
              <div class="otp">${otp}</div>
            </div>
            <p style="text-align: center; color: #667085;">Enter this code on the verification page to activate your account.</p>
            <div class="warning">
              <strong>Note:</strong> This OTP will expire in 10 minutes. If you didn't create an account with ShopTrack, please ignore this email.
            </div>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ShopTrack. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };
  
  return await sendEmail(emailData);
};

/**
 * Send password reset OTP
 * @param {String} email - Recipient email
 * @param {String} name - Recipient name
 * @param {String} otp - 6-digit OTP
 */
export const sendPasswordResetEmail = async (email, name, otp) => {
  const emailData = {
    sender: {
      name: process.env.BREVO_SENDER_NAME,
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: [
      {
        email: email,
        name: name,
      },
    ],
    subject: 'Reset Your ShopTrack Password',
    htmlContent: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #202939; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #172B4D; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #FFFFFF; padding: 40px; border: 1px solid #E5E7EB; border-top: none; }
          .otp-box { background: #FEE2E2; border: 2px dashed #DC2626; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
          .otp { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #DC2626; }
          .footer { text-align: center; padding: 20px; color: #667085; font-size: 12px; }
          .warning { background: #FEE2E2; border-left: 4px solid #DC2626; padding: 12px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">ShopTrack</h1>
            <p style="margin: 10px 0 0 0;">Password Reset Request</p>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>We received a request to reset your ShopTrack account password. Use the OTP below to reset your password:</p>
            <div class="otp-box">
              <p style="margin: 0 0 10px 0; color: #667085; font-size: 14px;">Your Reset Code</p>
              <div class="otp">${otp}</div>
            </div>
            <p style="text-align: center; color: #667085;">Enter this code on the password reset page.</p>
            <div class="warning">
              <strong>Security Notice:</strong>
              <ul style="margin: 10px 0;">
                <li>This OTP will expire in 10 minutes</li>
                <li>If you didn't request a password reset, please ignore this email</li>
                <li>Your password won't change until you complete the reset process</li>
              </ul>
            </div>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ShopTrack. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };
  
  return await sendEmail(emailData);
};

/**
 * Send password changed notification
 * @param {String} email - Recipient email
 * @param {String} name - Recipient name
 */
export const sendPasswordChangedNotification = async (email, name) => {
  const emailData = {
    sender: {
      name: process.env.BREVO_SENDER_NAME,
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: [
      {
        email: email,
        name: name,
      },
    ],
    subject: 'Your ShopTrack Password Was Changed',
    htmlContent: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #202939; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #172B4D; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #FFFFFF; padding: 40px; border: 1px solid #E5E7EB; border-top: none; }
          .footer { text-align: center; padding: 20px; color: #667085; font-size: 12px; }
          .success { background: #D1FAE5; border-left: 4px solid #16A34A; padding: 12px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">ShopTrack</h1>
            <p style="margin: 10px 0 0 0;">Password Changed Successfully</p>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <div class="success">
              <strong>✓ Success:</strong> Your ShopTrack password has been successfully changed.
            </div>
            <p>Your account password was changed on ${new Date().toLocaleString()}.</p>
            <p><strong>If you made this change:</strong> No further action is needed.</p>
            <p><strong>If you did NOT make this change:</strong> Please contact our support immediately as your account may be compromised.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ShopTrack. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };
  
  return await sendEmail(emailData);
};
