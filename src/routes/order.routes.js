// src/routes/order.routes.js
const express    = require('express');
const router     = express.Router();

const controller = require('../controllers/order.controller');
const { authenticate, checkRole } = require('../middleware/auth');
const validate   = require('../middleware/validate');
const {
  createOrderSchema,
  updateOrderStatusSchema,
} = require('../validators/order.validator');


/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Create a new order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customerName, items]
 *             properties:
 *               customerName:
 *                 type: string
 *                 example: Grace Boutique
 *               customerPhone:
 *                 type: string
 *                 example: "08012345678"
 *               notes:
 *                 type: string
 *                 example: Deliver before noon
 *               dueDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-03-30"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId:
 *                       type: string
 *                       example: cm1abc123
 *                     quantity:
 *                       type: integer
 *                       example: 5
 *     responses:
 *       201:
 *         description: Order created successfully.
 *       400:
 *         description: Insufficient stock.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.post(
  '/',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  validate(createOrderSchema),
  controller.createOrder
);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get all orders for the authenticated vendor
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, DELIVERED, CANCELLED]
 *         description: Filter by order status
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [PENDING, SUCCESS, FAILED]
 *         description: Filter by payment status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by order number or customer name
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date filter e.g. 2026-01-01
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *         description: End date filter e.g. 2026-03-31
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
 *         description: Orders retrieved successfully.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getOrders
);

/**
 * @swagger
 * /orders/overdue:
 *   get:
 *     summary: Get all overdue orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overdue orders retrieved successfully.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/overdue',
  authenticate,
  checkRole('ADMIN', 'VENDOR'),
  controller.getOverdueOrders
);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get a single order by ID
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order retrieved successfully.
 *       404:
 *         description: Order not found.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/:id',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getOrderById
);

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [CONFIRMED, DELIVERED, CANCELLED]
 *                 example: CONFIRMED
 *     responses:
 *       200:
 *         description: Order status updated successfully.
 *       400:
 *         description: Invalid status transition.
 *       404:
 *         description: Order not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.patch(
  '/:id/status',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  validate(updateOrderStatusSchema),
  controller.updateOrderStatus
);

module.exports = router;