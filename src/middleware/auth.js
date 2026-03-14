const { verifyToken } = require('../utils/jwt');
const prisma = require('../config/prisma');

//Authenticate 
// Verifies JWT token and attaches user to req.user
async function authenticate(req, res, next) {
  try {
    // Check header exists
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Extract and verify token
    const token   = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    // Find user in database
    const user = await prisma.user.findUnique({
      where:  { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        vendorId: true,
        vendor: {
          select: {
            id: true,
            name: true,
            isActive: true,
            trialEndsAt: true,
          },
        },
      },
    });

    // User not found
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists.',
      });
    }

    // Account deactivated
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
      });
    }

    // Email not verified
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before continuing.',
      });
    }

    // Vendor account suspended
    if (user.vendor && !user.vendor.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your vendor account has been suspended. Please contact support.',
      });
    }

    // Trial expired (skip check for ADMIN)
    if (
      user.role !== 'ADMIN' &&
      user.vendor?.trialEndsAt &&
      new Date(user.vendor.trialEndsAt) < new Date()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Your free trial has expired. Please subscribe to continue.',
      });
    }

    // Attach user to request
    req.user = user;
    next();

  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.',
      });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired. Please log in again.',
      });
    }
    next(err);
  }
}

//Check Role 
// Usage: checkRole('ADMIN') or checkRole('ADMIN', 'VENDOR')
function checkRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires one of the following roles: ${roles.join(', ')}.`,
      });
    }

    next();
  };
}

module.exports = { authenticate, checkRole };