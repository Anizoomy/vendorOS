// src/routes/product.routes.js
const express    = require('express');
const router     = express.Router();

const controller = require('../controllers/product.controller');
const { authenticate, checkRole } = require('../middleware/auth');
const validate   = require('../middleware/validate');
const {
  createProductSchema,
  updateProductSchema,
  restockProductSchema,
} = require('../validators/product.validator');

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product and inventory management
 */

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Create a new product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, sku, price]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rice 50kg
 *               sku:
 *                 type: string
 *                 example: RICE-50KG
 *               description:
 *                 type: string
 *                 example: Local parboiled rice
 *               price:
 *                 type: number
 *                 example: 85000
 *               costPrice:
 *                 type: number
 *                 example: 72000
 *               stock:
 *                 type: integer
 *                 example: 50
 *               reorderLevel:
 *                 type: integer
 *                 example: 10
 *               unit:
 *                 type: string
 *                 example: bag
 *     responses:
 *       201:
 *         description: Product created successfully.
 *       409:
 *         description: Product with this SKU already exists.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.post(
  '/',
  authenticate,
  checkRole('ADMIN', 'VENDOR'),
  validate(createProductSchema),
  controller.createProduct
);

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products for the authenticated vendor
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by product name or SKU
 *       - in: query
 *         name: lowStock
 *         schema:
 *           type: boolean
 *         description: Filter products at or below reorder level
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active or inactive products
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
 *         description: Products retrieved successfully.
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
 *                     data:
 *                       type: array
 *                     meta:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         pages:
 *                           type: integer
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getProducts
);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get a single product by ID
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product retrieved successfully.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Not authenticated.
 */
router.get(
  '/:id',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  controller.getProductById
);

/**
 * @swagger
 * /products/{id}:
 *   put:
 *     summary: Update product details
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rice 50kg Premium
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *                 example: 90000
 *               costPrice:
 *                 type: number
 *               reorderLevel:
 *                 type: integer
 *               unit:
 *                 type: string
 *     responses:
 *       200:
 *         description: Product updated successfully.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.put(
  '/:id',
  authenticate,
  checkRole('ADMIN', 'VENDOR'),
  validate(updateProductSchema),
  controller.updateProduct
);

/**
 * @swagger
 * /products/{id}/restock:
 *   patch:
 *     summary: Add stock quantity to a product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity:
 *                 type: integer
 *                 example: 30
 *     responses:
 *       200:
 *         description: Product restocked successfully.
 *       400:
 *         description: Product is deactivated.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Not authenticated.
 *       422:
 *         description: Validation failed.
 */
router.patch(
  '/:id/restock',
  authenticate,
  checkRole('ADMIN', 'VENDOR', 'STAFF'),
  validate(restockProductSchema),
  controller.restockProduct
);

/**
 * @swagger
 * /products/{id}/deactivate:
 *   patch:
 *     summary: Deactivate a product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product deactivated successfully.
 *       400:
 *         description: Product is already deactivated.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Not authenticated.
 */
router.patch(
  '/:id/deactivate',
  authenticate,
  checkRole('ADMIN', 'VENDOR'),
  controller.deactivateProduct
);

module.exports = router;