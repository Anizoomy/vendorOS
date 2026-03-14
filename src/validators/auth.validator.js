const Joi = require('joi');

//Reusable Rules

const password = Joi.string()
  .min(8)
  .pattern(/[A-Z]/, 'uppercase letter')
  .pattern(/[a-z]/, 'lowercase letter')
  .pattern(/[0-9]/, 'number')
  .pattern(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, 'special character')
  .messages({
    'string.min': 'Password must be at least 8 characters.',
    'string.pattern.name': 'Password must contain at least one {#name}.',
    'any.required': 'Password is required.',
  });

const otp = Joi.string()
  .length(6)
  .pattern(/^[0-9]+$/)
  .messages({
    'string.length': 'OTP must be exactly 6 digits.',
    'string.pattern.base': 'OTP must contain numbers only.',
    'any.required': 'OTP is required.',
  });

//Register 
const registerSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .required()
    .messages({
      'string.min': 'Name must be at least 2 characters.',
      'any.required': 'Name is required.',
    }),

  email: Joi.string()
    .email({ tlds: { allow: false } })
    .lowercase()
    .required()
    .messages({
      'string.email': 'Email must be a valid email address containing @ and a domain e.g. example@gmail.com.',
      'any.required': 'Email is required.',
    }),

  password: password.required(),

  //Role
  role: Joi.string()
    .valid('VENDOR', 'STAFF')
    .default('VENDOR')
    .messages({
      'any.only': 'Role must be either VENDOR or STAFF.',
    }),

  vendorName: Joi.when('role', {
    is:'VENDOR',
    then: Joi.string().trim().min(2).required().messages({
      'any.required': 'Business name is required for vendor accounts.',
      'string.min': 'Business name must be at least 2 characters.',
    }),
    otherwise: Joi.optional(),
  }),

  vendorPhone: Joi.string()
    .pattern(/^[0-9+\s\-()]{7,15}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Please provide a valid phone number.',
    }),
});

//Verify Email 
const verifyEmailSchema = Joi.object({
  userId: Joi.string()
    .required()
    .messages({
      'any.required': 'userId is required.',
    }),

  otp: otp.required(),
});

//Resend OTP 
const resendOtpSchema = Joi.object({
  userId: Joi.string()
    .required()
    .messages({
      'any.required': 'userId is required.',
    }),
});

//Login 
const loginSchema = Joi.object({
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .lowercase()
    .required()
    .messages({
      'string.email': 'Email must be a valid email address containing @ and a domain e.g. example@gmail.com.',
      'any.required': 'Email is required.',
    }),

  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required.',
    }),
});

//Forgot Password 
const forgotPasswordSchema = Joi.object({
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .lowercase()
    .required()
    .messages({
      'string.email': 'Email must be a valid email address containing @ and a domain e.g. example@gmail.com.',
      'any.required': 'Email is required.',
    }),
});

//Reset Password 
const resetPasswordSchema = Joi.object({
  userId: Joi.string()
    .required()
    .messages({
      'any.required': 'userId is required.',
    }),

  otp: otp.required(),

  newPassword: password
    .required()
    .messages({
      'any.required': 'New password is required.',
    }),
});

//Confirm Change Password 
const confirmChangePasswordSchema = Joi.object({
  otp: otp.required(),

  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Current password is required.',
    }),

  newPassword: password
    .invalid(Joi.ref('currentPassword'))
    .required()
    .messages({
      'any.invalid':  'New password must be different from your current password.',
      'any.required': 'New password is required.',
    }),
});

module.exports = {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  confirmChangePasswordSchema,
};