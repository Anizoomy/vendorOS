const authService = require('../services/auth.service');
const { success, error } = require('../utils/response');

//Register
async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return success(res, { userId: result.userId }, result.message, 201);
  } catch (err) {
    next(err);
  }
}

//Verify Email
async function verifyEmail(req, res, next) {
  try {
    const result = await authService.verifyEmail(req.body);
    return success(res, { token: result.token, user: result.user }, result.message);
  } catch (err) {
    next(err);
  }
}

//Resend OTP
async function resendOtp(req, res, next) {
  try {
    const result = await authService.resendOtp(req.body);
    return success(res, {}, result.message);
  } catch (err) {
    next(err);
  }
}

//Login 
async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return success(res, { token: result.token, user: result.user }, result.message);
  } catch (err) {
    // Pass userId in response for unverified email case
    // so frontend knows where to redirect for OTP verification
    if (err.statusCode === 403 && err.userId) {
      return error(res, err.message, 403, { userId: err.userId });
    }
    next(err);
  }
}

//Forgot Password 
async function forgotPassword(req, res, next) {
  try {
    const result = await authService.forgotPassword(req.body);
    return success(res, { userId: result.userId || null }, result.message);
  } catch (err) {
    next(err);
  }
}

//Reset Password 
async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body);
    return success(res, {}, result.message);
  } catch (err) {
    next(err);
  }
}

//Request Change Password
async function requestChangePassword(req, res, next) {
  try {
    const result = await authService.requestChangePassword({ userId: req.user.id });
    return success(res, {}, result.message);
  } catch (err) {
    next(err);
  }
}

//Confirm Change Password
async function confirmChangePassword(req, res, next) {
  try {
    const result = await authService.confirmChangePassword({
      userId: req.user.id,
      ...req.body,
    });
    return success(res, {}, result.message);
  } catch (err) {
    next(err);
  }
}

//Get Me
async function getMe(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id);
    return success(res, user, 'Profile retrieved successfully.');
  } catch (err) {
    next(err);
  }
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