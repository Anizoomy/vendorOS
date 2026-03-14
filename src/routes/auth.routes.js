const express = require('express');
const router  = express.Router();

const controller    = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const validate      = require('../middleware/validate');
const {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  confirmChangePasswordSchema,
} = require('../validators/auth.validator');


/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication and account management
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new vendor or staff account
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Titi Owolabi
 *               email:
 *                 type: string
 *                 example: titi@mamafood.ng
 *               password:
 *                 type: string
 *                 example: MyPass@123
 *               role:
 *                 type: string
 *                 enum: [VENDOR, STAFF]
 *                 example: VENDOR
 *               vendorName:
 *                 type: string
 *                 example: Mama Titi Foods
 *               vendorPhone:
 *                 type: string
 *                 example: "08012345678"
 *     responses:
 *       201:
 *         description: Registration successful. OTP sent to email.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Registration successful. A 6-digit OTP has been sent to your email.
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                       example: cm1abc123
 *       409:
 *         description: Email already exists.
 *       422:
 *         description: Validation failed.
 */
router.post('/register', validate(registerSchema), controller.register);

/**
 * @swagger
 * /auth/verify-email:
 *   post:
 *     summary: Verify email with OTP received after registration
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, otp]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: cm1abc123
 *               otp:
 *                 type: string
 *                 example: "847291"
 *     responses:
 *       200:
 *         description: Email verified. Returns JWT token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Email verified successfully. Welcome to VendorOS!
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       example: eyJhbGci...
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         email:
 *                           type: string
 *                         role:
 *                           type: string
 *       400:
 *         description: OTP invalid, expired, or email already verified.
 *       422:
 *         description: Validation failed.
 */
router.post('/verify-email', validate(verifyEmailSchema), controller.verifyEmail);

/**
 * @swagger
 * /auth/resend-otp:
 *   post:
 *     summary: Resend email verification OTP
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: cm1abc123
 *     responses:
 *       200:
 *         description: New OTP sent.
 *       400:
 *         description: Email already verified.
 *       404:
 *         description: User not found.
 *       422:
 *         description: Validation failed.
 */
router.post('/resend-otp', validate(resendOtpSchema), controller.resendOtp);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: titi@mamafood.ng
 *               password:
 *                 type: string
 *                 example: MyPass@123
 *     responses:
 *       200:
 *         description: Login successful. Returns JWT token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Login successful.
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       example: eyJhbGci...
 *                     user:
 *                       type: object
 *       401:
 *         description: Invalid email or password.
 *       403:
 *         description: Email not verified. New OTP sent automatically.
 *       422:
 *         description: Validation failed.
 */
router.post('/login', validate(loginSchema), controller.login);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request OTP to reset forgotten password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: titi@mamafood.ng
 *     responses:
 *       200:
 *         description: OTP sent if account exists.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: If an account with that email exists, an OTP has been sent.
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                       example: cm1abc123
 *       422:
 *         description: Validation failed.
 */
router.post('/forgot-password', validate(forgotPasswordSchema), controller.forgotPassword);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password using OTP from forgot-password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, otp, newPassword]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: cm1abc123
 *               otp:
 *                 type: string
 *                 example: "391827"
 *               newPassword:
 *                 type: string
 *                 example: NewPass@456
 *     responses:
 *       200:
 *         description: Password reset successfully.
 *       400:
 *         description: OTP invalid or expired.
 *       404:
 *         description: User not found.
 *       422:
 *         description: Validation failed.
 */
router.post('/reset-password', validate(resetPasswordSchema), controller.resetPassword);

/**
 * @swagger
 * /auth/change-password/request:
 *   post:
 *     summary: Request OTP to change password (must be logged in)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OTP sent to your email.
 *       401:
 *         description: Not authenticated.
 */
router.post('/change-password/request', authenticate, controller.requestChangePassword);

/**
 * @swagger
 * /auth/change-password/confirm:
 *   post:
 *     summary: Confirm password change with OTP and current password (must be logged in)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [otp, currentPassword, newPassword]
 *             properties:
 *               otp:
 *                 type: string
 *                 example: "284719"
 *               currentPassword:
 *                 type: string
 *                 example: OldPass@123
 *               newPassword:
 *                 type: string
 *                 example: NewPass@456
 *     responses:
 *       200:
 *         description: Password changed successfully.
 *       400:
 *         description: OTP invalid, expired, or current password incorrect.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.post('/change-password/confirm', authenticate, validate(confirmChangePasswordSchema), controller.confirmChangePassword);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current logged in user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *                     vendor:
 *                       type: object
 *       401:
 *         description: Not authenticated.
 */
router.get('/me', authenticate, controller.getMe);

module.exports = router;