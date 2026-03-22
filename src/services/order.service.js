const prisma = require('../config/prisma');

//Helper: Generate Order Number 
async function generateOrderNumber(vendorId) {
  const count = await prisma.order.count({ where: { vendorId } });
  const next = count + 1;
  return `ORD-${String(next).padStart(5, '0')}`; // ORD-00001, ORD-00002...
}

// CREATE ORDER
// Validates all products belong to vendor
// Checks stock availability
// Deducts stock
// Calculates totals

async function createOrder(vendorId, data) {
  const { customerName, customerPhone, notes, dueDate, items } = data;

  // Fetch all products in one query
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, vendorId, isActive: true },
  });

  // Make sure all products exist and belong to this vendor
  if (products.length !== productIds.length) {
    const foundIds = products.map((p) => p.id);
    const missingIds = productIds.filter((id) => !foundIds.includes(id));
    const err = new Error(`Some products were not found or are inactive: ${missingIds.join(', ')}`);
    err.statusCode = 404;
    throw err;
  }

  // Check stock availability for each item
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  for (const item of items) {
    const product = productMap[item.productId];
    if (product.stock < item.quantity) {
      const err = new Error(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}.`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  // Calculate totals
  const orderItems = items.map((item) => {
    const product = productMap[item.productId];
    const subtotal = parseFloat(product.price) * item.quantity;
    return {
      productId: item.productId,
      productName: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
      subtotal,
    };
  });

  const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

  // Generate order number
  const orderNumber = await generateOrderNumber(vendorId);

  // Create order + items + deduct stock in a transaction
  // Convert date string to full DateTime if provided
  const parsedDueDate = dueDate ? new Date(dueDate) : null;
  const order = await prisma.$transaction(async (tx) => {
    // Create the order
    const newOrder = await tx.order.create({
      data: {
        orderNumber,
        customerName,
        customerPhone,
        notes,
        dueDate: parsedDueDate,
        totalAmount,
        balance: totalAmount, // balance starts equal to totalAmount
        vendorId,
        items: {
          create: orderItems,
        },
      },
      include: { items: true },
    });

    // Deduct stock for each product
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    return newOrder;
  });

  return order;
}

// GET ALL ORDERS
async function getOrders(vendorId, query) {
  const {
    status,
    paymentStatus,
    search,
    page = 1,
    limit = 20,
    from,
    to,
  } = query;

  const where = { vendorId };

  if (status) where.status = status;
  if (paymentStatus) where.paymentStatus = paymentStatus;

  // Date range filter
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  // Search by order number or customer name
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const take = parseInt(limit);

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: { items: true },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders,
    meta: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
}

// GET ONE ORDER
async function getOrderById(vendorId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, vendorId },
    include: { items: true, payments: true },
  });

  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  return order;
}

// UPDATE ORDER STATUS
// PENDING, CONFIRMED, DELIVERED
// Any status CANCELLED (restores stock)
async function updateOrderStatus(vendorId, orderId, status) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, vendorId },
    include: { items: true },
  });

  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  // Validate status transitions
  const validTransitions = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['DELIVERED', 'CANCELLED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  if (!validTransitions[order.status].includes(status)) {
    const err = new Error(
      `Cannot change order status from ${order.status} to ${status}.`
    );
    err.statusCode = 400;
    throw err;
  }

  // If cancelling — restore stock in a transaction
  if (status === 'CANCELLED') {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Restore stock for each item
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // Update order status
      return tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });
    });

    return updatedOrder;
  }

  // Otherwise just update the status
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status },
  });

  return updated;
}

// GET OVERDUE ORDERS
// Orders where dueDate has passed and payment is not SUCCESS
async function getOverdueOrders(vendorId) {
  const orders = await prisma.order.findMany({
    where: {
      vendorId,
      paymentStatus: { not: 'SUCCESS' },
      dueDate: { lt: new Date() },
      status: { not: 'CANCELLED' },
    },
    orderBy: { dueDate: 'asc' },
    include: { items: true },
  });

  return orders;
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getOverdueOrders,
};