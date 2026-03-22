const prisma = require('../config/prisma');
const { v4: uuidv4 } = require('uuid');
const { initiateCharge, verifyTransaction, verifyWebhookSignature } = require('../config/payment');


// INITIATE PAYMENT
async function initiatePayment(vendorId, data) {
  const { orderId, channel, customerEmail } = data;

  const order = await prisma.order.findFirst({
    where: { id: orderId, vendorId },
  });

  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  if (order.status === 'CANCELLED') {
    const err = new Error('Cannot initiate payment for a cancelled order.');
    err.statusCode = 400;
    throw err;
  }

  if (order.paymentStatus === 'SUCCESS') {
    const err = new Error('This order has already been fully paid.');
    err.statusCode = 400;
    throw err;
  }

  const internalRef = `VP-${uuidv4().replace(/-/g, '').substring(0, 16).toUpperCase()}`;

  const korapayResponse = await initiateCharge({
    amount: parseFloat(order.balance),
    currency: 'NGN',
    reference: internalRef,
    customerEmail,
    customerName: order.customerName,
    channels: channel ? [channel.toLowerCase()] : ['card', 'bank_transfer', 'pay_with_bank'],
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      vendorId,
    },
  });

  await prisma.payment.create({
    data: {
      orderId,
      amount: parseFloat(order.balance),
      channel: channel || 'CARD',
      status: 'PENDING',
      internalRef,
    },
  });

  return {
    checkoutUrl: korapayResponse.data.checkout_url,
    reference: internalRef,
    amount: order.balance,
    orderNumber: order.orderNumber,
  };
}


// VERIFY PAYMENT
async function verifyPayment(reference) {
  const payment = await prisma.payment.findUnique({
    where: { internalRef: reference },
    include: { order: true },
  });

  if (!payment) {
    const err = new Error('Payment record not found.');
    err.statusCode = 404;
    throw err;
  }

  const korapayResponse = await verifyTransaction(reference);
  const korapayStatus = korapayResponse.data.status;

  const newStatus = korapayStatus === 'success' ? 'SUCCESS'
    : korapayStatus === 'failed' ? 'FAILED'
      : 'PENDING';

  if (newStatus === payment.status) {
    return { message: 'Payment status unchanged.', payment };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        korapayRef: data.payment_reference || data.reference || null,
        paidAt: newStatus === 'SUCCESS' ? new Date() : null,
      },
    });

    if (newStatus === 'SUCCESS') {
      const newAmountPaid = parseFloat(payment.order.amountPaid) + parseFloat(payment.amount);
      const newBalance = parseFloat(payment.order.totalAmount) - newAmountPaid;

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          amountPaid: newAmountPaid,
          balance: newBalance,
          paymentStatus: newBalance === 0 ? 'SUCCESS' : 'PENDING',
        },
      });
    }

    return updatedPayment;
  });

  return { message: `Payment ${newStatus.toLowerCase()}.`, payment: updated };
}


// HANDLE WEBHOOK
async function handleWebhook(payload, signature) {
  const isValid = verifyWebhookSignature(payload, signature);
  if (!isValid) {
    const err = new Error('Invalid webhook signature.');
    err.statusCode = 401;
    throw err;
  }

  const { event, data } = payload;

  if (!['charge.success', 'charge.failed'].includes(event)) {
    return { message: 'Event ignored.' };
  }

  const reference = data.reference;
  const newStatus = event === 'charge.success' ? 'SUCCESS' : 'FAILED';

  const payment = await prisma.payment.findUnique({
    where: { internalRef: reference },
    include: { order: true },
  });

  if (!payment) return { message: 'Payment not found. Ignoring.' };
  if (payment.status === newStatus) return { message: 'Already processed.' };

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        korapayRef: data.payment_reference || data.reference || null,
        paidAt: newStatus === 'SUCCESS' ? new Date() : null,
      },
    });

    if (newStatus === 'SUCCESS') {
      const newAmountPaid = parseFloat(payment.order.amountPaid) + parseFloat(payment.amount);
      const newBalance = parseFloat(payment.order.totalAmount) - newAmountPaid;

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          amountPaid: newAmountPaid,
          balance: newBalance,
          paymentStatus: newBalance === 0 ? 'SUCCESS' : 'PENDING',
        },
      });
    }
  });

  return { message: 'Webhook processed successfully.' };
}


// RECORD MANUAL PAYMENT
async function recordPayment(vendorId, data) {
  const { orderId, amount, channel, korapayRef } = data;

  const order = await prisma.order.findFirst({
    where: { id: orderId, vendorId },
  });

  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  if (order.status === 'CANCELLED') {
    const err = new Error('Cannot record payment for a cancelled order.');
    err.statusCode = 400;
    throw err;
  }

  const currentBalance = parseFloat(order.balance);
  if (amount > currentBalance) {
    const err = new Error(
      `Payment amount (₦${amount.toLocaleString()}) exceeds outstanding balance (₦${currentBalance.toLocaleString()}).`
    );
    err.statusCode = 400;
    throw err;
  }

  const internalRef = `VP-${uuidv4().replace(/-/g, '').substring(0, 16).toUpperCase()}`;
  const newAmountPaid = parseFloat(order.amountPaid) + amount;
  const newBalance = parseFloat(order.totalAmount) - newAmountPaid;
  const newPaymentStatus = newBalance === 0 ? 'SUCCESS' : 'PENDING';

  const payment = await prisma.$transaction(async (tx) => {
    const newPayment = await tx.payment.create({
      data: {
        orderId,
        amount,
        channel,
        status: 'SUCCESS',
        korapayRef: korapayRef || null,
        internalRef,
        paidAt: new Date(),
      },
    });

    await tx.order.update({
      where: { id: orderId },
      data: {
        amountPaid: newAmountPaid,
        balance: newBalance,
        paymentStatus: newPaymentStatus,
      },
    });

    return newPayment;
  });

  return {
    payment,
    order: {
      id: orderId,
      totalAmount: order.totalAmount,
      amountPaid: newAmountPaid,
      balance: newBalance,
      paymentStatus: newPaymentStatus,
    },
  };
}


// GET PAYMENTS FOR AN ORDER
async function getOrderPayments(vendorId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, vendorId },
  });

  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  const payments = await prisma.payment.findMany({
    where: { orderId },
    orderBy: { createdAt: 'desc' },
  });

  return {
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      amountPaid: order.amountPaid,
      balance: order.balance,
      paymentStatus: order.paymentStatus,
    },
    payments,
  };
}


// GET ALL PAYMENTS
async function getPayments(vendorId, query) {
  const { channel, status, page = 1, limit = 20, from, to } = query;

  const orderIds = await prisma.order.findMany({
    where: { vendorId },
    select: { id: true },
  });

  const ids = orderIds.map((o) => o.id);
  const where = { orderId: { in: ids } };

  if (channel) where.channel = channel;
  if (status) where.status = status;

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const take = parseInt(limit);

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        order: {
          select: { orderNumber: true, customerName: true },
        },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    data: payments,
    meta: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
}

module.exports = {
  initiatePayment,
  verifyPayment,
  handleWebhook,
  recordPayment,
  getOrderPayments,
  getPayments,
};