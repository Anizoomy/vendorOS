const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const setupSwagger = require('./config/swagger');
const authRoutes   = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const orderRoutes = require('./routes/order.routes');
const paymentRoutes = require('./routes/payment.routes');

const app = express();

//Security Headers
app.use(helmet());

//CORS
app.use(cors());

//Body Parsing 
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//HTTP Request Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

//Global Rate Limiter
// Max 100 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

//Auth Rate Limiter
// Stricter — max 10 requests per 15 minutes per IP
// Applied only to auth routes below
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
      success: false,
      message: 'Too many attempts, please try again later.',
    },
});
app.use(globalLimiter);

setupSwagger(app);

//Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'VendorOS API is running.',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);

//404 Handler 
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found.`,
  });
});

//Global Error Handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path} -`, err.message);

  // Prisma unique constraint error
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: `A record with that ${err.meta?.target?.join(', ')} already exists.`,
    });
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Record not found.',
    });
  }

  const statusCode = err.statusCode || 500;

  // Hide error details in production
  const message =
    process.env.NODE_ENV === 'development'
      ? err.message
      : statusCode < 500
      ? err.message
      : 'Something went wrong. Please try again later.';

  res.status(statusCode).json({ success: false, message });
});

module.exports = app;