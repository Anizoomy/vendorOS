const Joi = require('joi');

//Create Order 
const createOrderSchema = Joi.object({
  customerName: Joi.string()
    .trim()
    .min(2)
    .required()
    .messages({
      'string.min':   'Customer name must be at least 2 characters.',
      'any.required': 'Customer name is required.',
    }),

  customerPhone: Joi.string()
    .pattern(/^[0-9+\s\-()]{7,15}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Please provide a valid phone number.',
    }),

  notes: Joi.string()
    .trim()
    .optional()
    .allow(''),

  dueDate: Joi.date()
    .iso()
    .greater('now')
    .optional()
    .messages({
      'date.greater': 'Due date must be in the future.',
      'date.iso':     'Due date must be a valid date e.g. 2026-03-20.',
    }),

  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string()
          .required()
          .messages({
            'any.required': 'Product ID is required for each item.',
          }),

        quantity: Joi.number()
          .integer()
          .min(1)
          .required()
          .messages({
            'number.min':     'Quantity must be at least 1.',
            'number.integer': 'Quantity must be a whole number.',
            'any.required':   'Quantity is required for each item.',
          }),
      })
    )
    .min(1)
    .required()
    .messages({
      'array.min':    'Order must have at least one item.',
      'any.required': 'Order items are required.',
    }),
});

//Update Order Status 
const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('CONFIRMED', 'DELIVERED', 'CANCELLED')
    .required()
    .messages({
      'any.only':     'Status must be CONFIRMED, DELIVERED or CANCELLED.',
      'any.required': 'Status is required.',
    }),
});

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema,
};