const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES) || 10;

//Generate OTP 
// Creates a 6-digit code, hashes it, stores in DB
// Returns the plain code to be sent via email
async function generateOtp(userId, purpose) {
  // Invalidate any existing unused OTPs for this user + purpose
  await prisma.otp.updateMany({
    where: { userId, purpose, used: false },
    data:  { used: true },
  });

  // Generate plain 6-digit code and hash it for secure storage
  const plainCode  = String(Math.floor(100000 + Math.random() * 900000));
  const hashedCode = await bcrypt.hash(plainCode, 10);
  const expiresAt  = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

  await prisma.otp.create({
    data: { userId, purpose, code: hashedCode, expiresAt },
  });

  return plainCode; // this is what gets emailed to the user
}

//Verify OTP 
// Checks code is valid, not expired, not already used
// Marks it as used if valid
async function verifyOtp(userId, purpose, plainCode) {
  // Find the most recent unused and unexpired OTP
  const otp = await prisma.otp.findFirst({
    where: {
      userId,
      purpose,
      used:      false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    const err = new Error('OTP is invalid or has expired.');
    err.statusCode = 400;
    throw err;
  }

  const isMatch = await bcrypt.compare(plainCode, otp.code);
  if (!isMatch) {
    const err = new Error('Incorrect OTP code.');
    err.statusCode = 400;
    throw err;
  }

  // Mark OTP as used so it can't be reused
  await prisma.otp.update({
    where: { id: otp.id },
    data:  { used: true },
  });

  return otp;
}

module.exports = { generateOtp, verifyOtp };