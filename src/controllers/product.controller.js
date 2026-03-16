const productService = require('../services/product.service');
const { success } = require('../utils/response');

//Create Product 
async function createProduct(req, res, next) {
  try {
    const product = await productService.createProduct(req.user.vendorId, req.body);
    return success(res, product, 'Product created successfully.', 201);
  } catch (err) {
    next(err);
  }
}

//Get All Products 
async function getProducts(req, res, next) {
  try {
    const result = await productService.getProducts(req.user.vendorId, req.query);
    return success(res, result, 'Products retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

//Get One Product 
async function getProductById(req, res, next) {
  try {
    const product = await productService.getProductById(req.user.vendorId, req.params.id);
    return success(res, product, 'Product retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

//Update Product 
async function updateProduct(req, res, next) {
  try {
    const product = await productService.updateProduct(req.user.vendorId, req.params.id, req.body);
    return success(res, product, 'Product updated successfully.');
  } catch (err) {
    next(err);
  }
}

//Restock Product
async function restockProduct(req, res, next) {
  try {
    const product = await productService.restockProduct(
      req.user.vendorId,
      req.params.id,
      req.body.quantity
    );
    return success(res, product, 'Product restocked successfully.');
  } catch (err) {
    next(err);
  }
}

//Deactivate Product
async function deactivateProduct(req, res, next) {
  try {
    const product = await productService.deactivateProduct(req.user.vendorId, req.params.id);
    return success(res, product, 'Product deactivated successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  restockProduct,
  deactivateProduct,
};