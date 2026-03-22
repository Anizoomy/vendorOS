const express = require('express');
const router = express.Router();

const controller = require('../controllers/payment.controller');
const { authenticate, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  initiatePaymentSchema,
  recordPaymentSchema,
} = require('../validators/payment.validator');

/**
 * @swagger
 * tags:
 *   name: Payments
 *   description: Payment recording and tracking
 */

/**
 * @swagger
 * /payments/initiate:
 *   post:
 *     summary: Initiate a Korapay payment for an order
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, customerEmail]
 *             properties:
 *               orderId:
 *                 type: string
 *                 example: cm1abc123
 *               customerEmail:
 *                 type: string
 *                 example: grace@boutique.ng
 *               channel:
 *                 type: string
 *                 enum: [CARD, BANK_TRANSFER, PAY_WITH_BANK]
 *                 example: BANK_TRANSFER
 *     responses:
 *       201:
 *         description: Payment initiated. Returns checkout URL.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     checkoutUrl:
 *                       type: string
 *                       example: https://checkout.korapay.com/xxx
 *                     reference:
 *                       type: string
 *                     amount:
 *                       type: number
 *                     orderNumber:
 *                       type: string
 *       400:
 *         description: Order already paid or cancelled.
 *       404:
 *         description: Order not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.post(
  '/initiate',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  validate(initiatePaymentSchema),
  controller.initiatePayment
);

/**
 * @swagger
 * /payments/verify:
 *   get:
 *     summary: Verify payment status after Korapay redirect
 *     tags: [Payments]
 *     parameters:
 *       - in: query
 *         name: reference
 *         required: true
 *         schema:
 *           type: string
 *         description: Internal payment reference
 *     responses:
 *       200:
 *         description: Payment status verified.
 *       404:
 *         description: Payment not found.
 */
router.get('/verify', controller.verifyPayment);

/**
 * @swagger
 * /payments/webhook:
 *   post:
 *     summary: Korapay webhook endpoint
 *     tags: [Payments]
 *     description: Called automatically by Korapay after payment. Do not call manually.
 *     responses:
 *       200:
 *         description: Webhook processed.
 *       401:
 *         description: Invalid webhook signature.
 */
router.post('/webhook', controller.handleWebhook);

/**
 * @swagger
 * /payments/record:
 *   post:
 *     summary: Record a manual payment (cash or offline)
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, amount, channel]
 *             properties:
 *               orderId:
 *                 type: string
 *                 example: cm1abc123
 *               amount:
 *                 type: number
 *                 example: 42000
 *               channel:
 *                 type: string
 *                 enum: [CARD, BANK_TRANSFER, PAY_WITH_BANK]
 *                 example: BANK_TRANSFER
 *               korapayRef:
 *                 type: string
 *                 example: KPY-abc123xyz
 *     responses:
 *       201:
 *         description: Payment recorded successfully.
 *       400:
 *         description: Amount exceeds balance or order is cancelled.
 *       404:
 *         description: Order not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.post(
  '/record',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  validate(recordPaymentSchema),
  controller.recordPayment
);

/**
 * @swagger
 * /payments:
 *   get:
 *     summary: Get all payments for the authenticated vendor
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: channel
 *         schema:
 *           type: string
 *           enum: [CARD, BANK_TRANSFER, PAY_WITH_BANK]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, SUCCESS, FAILED]
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Payments retrieved successfully.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getPayments
);

/**
 * @swagger
 * /payments/order/{orderId}:
 *   get:
 *     summary: Get all payments for a specific order
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payments retrieved successfully.
 *       404:
 *         description: Order not found.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/order/:orderId',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getOrderPayments
);

module.exports = router;