const paymentService = require('../services/payment.service');
const { success } = require('../utils/response');

// Initiate Payment 
async function initiatePayment(req, res, next) {
  try {
    const result = await paymentService.initiatePayment(req.user.vendorId, req.body);
    return success(res, result, 'Payment initiated successfully.', 201);
  } catch (err) {
    next(err);
  }
}

//Verify Payment 
async function verifyPayment(req, res, next) {
  try {
    const result = await paymentService.verifyPayment(req.query.reference);
    return success(res, result, result.message);
  } catch (err) {
    next(err);
  }
}

//Handle Webhook 
async function handleWebhook(req, res, next) {
  try {
    const signature = req.headers['x-korapay-signature'];
    const result = await paymentService.handleWebhook(req.body, signature);
    return success(res, result, result.message);
  } catch (err) {
    next(err);
  }
}

//Record Manual Payment 
async function recordPayment(req, res, next) {
  try {
    const result = await paymentService.recordPayment(req.user.vendorId, req.body);
    return success(res, result, 'Payment recorded successfully.', 201);
  } catch (err) {
    next(err);
  }
}

//Get Payments For An Order 
async function getOrderPayments(req, res, next) {
  try {
    const result = await paymentService.getOrderPayments(
      req.user.vendorId,
      req.params.orderId
    );
    return success(res, result, 'Payments retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

//Get All Payments
async function getPayments(req, res, next) {
  try {
    const result = await paymentService.getPayments(req.user.vendorId, req.query);
    return success(res, result, 'Payments retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  initiatePayment,
  verifyPayment,
  handleWebhook,
  recordPayment,
  getOrderPayments,
  getPayments,
};