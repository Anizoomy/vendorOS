const Joi = require('joi');

//Create Product
const createProductSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .required()
    .messages({
      'string.min':   'Product name must be at least 2 characters.',
      'any.required': 'Product name is required.',
    }),
// stock keeping unit
  sku: Joi.string()
    .trim()
    .uppercase()
    .required()
    .messages({
      'any.required': 'SKU is required.',
    }),

  description: Joi.string()
    .trim()
    .optional()
    .allow(''),

  price: Joi.number()
    .positive()
    .precision(2)
    .required()
    .messages({
      'number.positive': 'Price must be a positive number.',
      'any.required':    'Price is required.',
    }),

  costPrice: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'Cost price must be a positive number.',
    }),

  stock: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .messages({
      'number.min': 'Stock cannot be negative.',
    }),

  reorderLevel: Joi.number()
    .integer()
    .min(0)
    .default(5)
    .messages({
      'number.min': 'Reorder level cannot be negative.',
    }),

  unit: Joi.string()
    .trim()
    .optional()
    .allow('')
    .messages({
      'string.base': 'Unit must be a string e.g. bag, carton, litre.',
    }),
});

//Update Product
const updateProductSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .optional()
    .messages({
      'string.min': 'Product name must be at least 2 characters.',
    }),

  description: Joi.string()
    .trim()
    .optional()
    .allow(''),

  price: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'Price must be a positive number.',
    }),

  costPrice: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'Cost price must be a positive number.',
    }),

  reorderLevel: Joi.number()
    .integer()
    .min(0)
    .optional()
    .messages({
      'number.min': 'Reorder level cannot be negative.',
    }),

  unit: Joi.string()
    .trim()
    .optional()
    .allow(''),
});

//Restock Product
const restockProductSchema = Joi.object({
  quantity: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      'number.min':   'Quantity must be at least 1.',
      'number.integer': 'Quantity must be a whole number.',
      'any.required': 'Quantity is required.',
    }),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  restockProductSchema,
};