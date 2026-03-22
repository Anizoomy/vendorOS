const Joi = require('joi');

// Initiate Payment 
const initiatePaymentSchema = Joi.object({
  orderId: Joi.string()
    .required()
    .messages({
      'any.required': 'Order ID is required.',
    }),

  customerEmail: Joi.string()
    .email({ tlds: { allow: false } })
    .required()
    .messages({
      'string.email': 'Please provide a valid customer email address.',
      'any.required': 'Customer email is required.',
    }),

  channel: Joi.string()
    .valid('CARD', 'BANK_TRANSFER', 'PAY_WITH_BANK')
    .optional()
    .messages({
      'any.only': 'Channel must be CARD, BANK_TRANSFER or PAY_WITH_BANK.',
    }),
});

// Record Manual Payment 
const recordPaymentSchema = Joi.object({
  orderId: Joi.string()
    .required()
    .messages({
      'any.required': 'Order ID is required.',
    }),

  amount: Joi.number()
    .positive()
    .precision(2)
    .required()
    .messages({
      'number.positive': 'Amount must be a positive number.',
      'any.required':    'Amount is required.',
    }),

  channel: Joi.string()
    .valid('CARD', 'BANK_TRANSFER', 'PAY_WITH_BANK')
    .required()
    .messages({
      'any.only':     'Channel must be CARD, BANK_TRANSFER or PAY_WITH_BANK.',
      'any.required': 'Payment channel is required.',
    }),

  korapayRef: Joi.string()
    .optional()
    .allow(''),
});

module.exports = {
  initiatePaymentSchema,
  recordPaymentSchema,
};