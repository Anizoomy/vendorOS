// src/services/product.service.js
const prisma = require('../config/prisma');

// CREATE PRODUCT
async function createProduct(vendorId, data) {
  const { name, sku, description, price, costPrice, stock, reorderLevel, unit } = data;

  // Check if SKU already exists for this vendor
  const existing = await prisma.product.findUnique({
    where: { vendorId_sku: { vendorId, sku } },
  });

  if (existing) {
    const err = new Error(`A product with SKU "${sku}" already exists in your catalogue.`);
    err.statusCode = 409;
    throw err;
  }

  const product = await prisma.product.create({
    data: {
      name,
      sku,
      description,
      price,
      costPrice,
      stock:        stock        ?? 0,
      reorderLevel: reorderLevel ?? 5,
      unit,
      vendorId,
    },
  });

  return product;
}

// GET ALL PRODUCTS
async function getProducts(vendorId, query) {
  const {
    search,
    lowStock,
    isActive,
    page  = 1,
    limit = 20,
  } = query;

  const where = { vendorId };

  // Filter by active status
  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }

  // Filter low stock — products at or below reorder level
  if (lowStock === 'true') {
    where.stock = { lte: prisma.product.fields.reorderLevel };
  }

  // Search by name or SKU
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { sku:  { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip  = (parseInt(page) - 1) * parseInt(limit);
  const take  = parseInt(limit);

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  // Flag each product if it is low on stock
  const data = products.map((p) => ({
    ...p,
    isLowStock: p.stock <= p.reorderLevel,
  }));

  return {
    data,
    meta: {
      total,
      page:  parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
}

// GET ONE PRODUCT
async function getProductById(vendorId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: vendorId, vendorId },
  });

  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }

  return {
    ...product,
    isLowStock: product.stock <= product.reorderLevel,
  };
}

// UPDATE PRODUCT
async function updateProduct(vendorId, productId, data) {
  // Make sure product belongs to this vendor
  const product = await prisma.product.findFirst({
    where: { id: productId, vendorId },
  });

  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data,
  });

  return updated;
}

// RESTOCK PRODUCT
// Adds quantity to existing stock
async function restockProduct(vendorId, productId, quantity) {
  const product = await prisma.product.findFirst({
    where: { id: productId, vendorId },
  });

  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }

  if (!product.isActive) {
    const err = new Error('Cannot restock a deactivated product.');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data:  { stock: { increment: quantity } },
  });

  return updated;
}

// DEACTIVATE PRODUCT
// Soft delete, product stays in DB for order history
async function deactivateProduct(vendorId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, vendorId },
  });

  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }

  if (!product.isActive) {
    const err = new Error('Product is already deactivated.');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data:  { isActive: false },
  });

  return updated;
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  restockProduct,
  deactivateProduct,
};