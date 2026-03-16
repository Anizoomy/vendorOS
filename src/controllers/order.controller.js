const orderService = require('../services/order.service');
const { success } = require('../utils/response');

//Create Order 
async function createOrder(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user.vendorId, req.body);
    return success(res, order, 'Order created successfully.', 201);
  } catch (err) {
    next(err);
  }
}

//Get All Orders 
async function getOrders(req, res, next) {
  try {
    const result = await orderService.getOrders(req.user.vendorId, req.query);
    return success(res, result, 'Orders retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

//Get One Order
async function getOrderById(req, res, next) {
  try {
    const order = await orderService.getOrderById(req.user.vendorId, req.params.id);
    return success(res, order, 'Order retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

//Update Order Status 
async function updateOrderStatus(req, res, next) {
  try {
    const order = await orderService.updateOrderStatus(
      req.user.vendorId,
      req.params.id,
      req.body.status
    );
    return success(res, order, 'Order status updated successfully.');
  } catch (err) {
    next(err);
  }
}

//Get Overdue Orders 
async function getOverdueOrders(req, res, next) {
  try {
    const orders = await orderService.getOverdueOrders(req.user.vendorId);
    return success(res, orders, 'Overdue orders retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getOverdueOrders,
};