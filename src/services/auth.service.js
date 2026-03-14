const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { signToken } = require('../utils/jwt');
const { generateOtp, verifyOtp } = require('../utils/otp');
const { sendOtpEmail } = require('../config/email');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 10;

// REGISTER
//creates user + vendor, sends OTP
async function register({ name, email, password, role, vendorName, vendorPhone }) {
  // Check if email already exists
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    // If account exists but not verified — resend OTP
    if (!existing.isEmailVerified) {
      const otp = await generateOtp(existing.id, 'EMAIL_VERIFICATION');
      await sendOtpEmail(email, otp, 'EMAIL_VERIFICATION');
      return {
        message: 'Account already exists but is not verified. A new OTP has been sent to your email.',
        userId:  existing.id,
      };
    }
    // If account exists and is verified — reject
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // If role is VENDOR create a vendor record first
  let vendorId = null;
  if (role === 'VENDOR') {
    const vendor = await prisma.vendor.create({
      data: {
        name: vendorName,
        phone: vendorPhone || null,
        trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });
    vendorId = vendor.id;
  }

  // Create user
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      vendorId,
    },
  });

  // Generate OTP and send email
  const otp = await generateOtp(user.id, 'EMAIL_VERIFICATION');
  await sendOtpEmail(email, otp, 'EMAIL_VERIFICATION');

  return {
    message: 'Registration successful. A 6-digit OTP has been sent to your email.',
    userId:  user.id,
  };
}


// VERIFY EMAIL
//submit OTP to activate account
async function verifyEmail({ userId, otp }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  if (user.isEmailVerified) {
    const err = new Error('Email is already verified. Please log in.');
    err.statusCode = 400;
    throw err;
  }

  // Verify the OTP
  await verifyOtp(userId, 'EMAIL_VERIFICATION', otp);

  // Activate account
  await prisma.user.update({
    where: { id: userId },
    data:  { isEmailVerified: true },
  });

  // Sign token so user is logged in immediately after verification
  const token = signToken({
    userId: user.id,
    role: user.role,
    vendorId: user.vendorId,
  });

  return {
    message: 'Email verified successfully. Welcome to VendorOS!',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      vendorId: user.vendorId,
    },
  };
}

// RESEND VERIFICATION OTP
async function resendOtp({ userId }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  if (user.isEmailVerified) {
    const err = new Error('Email is already verified. Please log in.');
    err.statusCode = 400;
    throw err;
  }

  const otp = await generateOtp(user.id, 'EMAIL_VERIFICATION');
  await sendOtpEmail(user.email, otp, 'EMAIL_VERIFICATION');

  return {
    message: 'A new OTP has been sent to your email.',
  };
}


// LOGIN
async function login({ email, password }) {
  // Find user with vendor info
  const user = await prisma.user.findUnique({
    where:   { email },
    include: {
      vendor: {
        select: { id: true, name: true, isActive: true, trialEndsAt: true },
      },
    },
  });

  // Use same error for wrong email or wrong password
  // Never reveal which one is wrong
  if (!user) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  // If email not verified, resend OTP automatically
  if (!user.isEmailVerified) {
    const otp = await generateOtp(user.id, 'EMAIL_VERIFICATION');
    await sendOtpEmail(user.email, otp, 'EMAIL_VERIFICATION');
    const err = new Error('Email not verified. A new OTP has been sent to your email.');
    err.statusCode = 403;
    err.userId = user.id;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error('Your account has been deactivated. Please contact support.');
    err.statusCode = 403;
    throw err;
  }

  if (user.vendor && !user.vendor.isActive) {
    const err = new Error('Your vendor account has been suspended. Please contact support.');
    err.statusCode = 403;
    throw err;
  }

  const token = signToken({
    userId:   user.id,
    role:     user.role,
    vendorId: user.vendorId,
  });

  return {
    message: 'Login successful.',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      vendorId: user.vendorId,
      vendor: user.vendor
        ? { name: user.vendor.name, trialEndsAt: user.vendor.trialEndsAt }
        : null,
    },
  };
}

// FORGOT PASSWORD
//send OTP to email
async function forgotPassword({ email }) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success, never reveal if email exists or not
  if (!user || !user.isEmailVerified) {
    return {
      message: 'If an account with that email exists, an OTP has been sent.',
    };
  }

  const otp = await generateOtp(user.id, 'FORGOT_PASSWORD');
  await sendOtpEmail(email, otp, 'FORGOT_PASSWORD');

  return {
    message: 'If an account with that email exists, an OTP has been sent.',
    userId:  user.id,
  };
}


// RESET PASSWORD
//verify OTP + set new password
async function resetPassword({ userId, otp, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  // Verify OTP
  await verifyOtp(userId, 'FORGOT_PASSWORD', otp);

  // Hash and save new password
  const hashed = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data:  { password: hashed },
  });

  return {
    message: 'Password reset successfully. You can now log in with your new password.',
  };
}


// REQUEST CHANGE PASSWORD (authenticated)
//send OTP to logged in user's email
async function requestChangePassword({ userId }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  const otp = await generateOtp(userId, 'CHANGE_PASSWORD');
  await sendOtpEmail(user.email, otp, 'CHANGE_PASSWORD');

  return {
    message: 'An OTP has been sent to your email to confirm the password change.',
  };
}


// CONFIRM CHANGE PASSWORD (authenticated)
//verify OTP + current password + set new password
async function confirmChangePassword({ userId, otp, currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  // Verify current password
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    const err = new Error('Current password is incorrect.');
    err.statusCode = 400;
    throw err;
  }

  // Verify OTP
  await verifyOtp(userId, 'CHANGE_PASSWORD', otp);

  // Hash and save new password
  const hashed = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data:  { password: hashed },
  });

  return {
    message: 'Password changed successfully.',
  };
}


// GET ME
// Returns current logged in user's profile
async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isEmailVerified: true,
      createdAt: true,
      vendor: {
        select: {
          id: true,
          name: true,
          phone: true,
          isActive: true,
          trialEndsAt: true,
        },
      },
    },
  });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  return user;
}

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  forgotPassword,
  resetPassword,
  requestChangePassword,
  confirmChangePassword,
  getMe,
};