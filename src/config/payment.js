const axios = require('axios');
const crypto = require('crypto');

const KORAPAY_BASE_URL  = process.env.KORAPAY_BASE_URL;
const KORAPAY_SECRET_KEY = process.env.KORAPAY_SECRET_KEY;
// const KORAPAY_PUBLIC_KEY = process.env.KORAPAY_PUBLIC_KEY;

//Korapay Axios Instance
const korapay = axios.create({
  baseURL: KORAPAY_BASE_URL,
  headers: {
    Authorization: `Bearer ${KORAPAY_SECRET_KEY}`,
    'Content-Type': 'application/json',
  },
});


// INITIATE CHARGE
async function initiateCharge({ amount, currency = 'NGN', reference, customerEmail, customerName, channels, redirectUrl, metadata }) {
  const response = await korapay.post('/charges/initialize', {
    amount,
    currency,
    reference,
    customer: {
      email: customerEmail,
      name:  customerName,
    },
    channels:     channels || ['card', 'bank_transfer', 'pay_with_bank'],
    redirect_url: redirectUrl || process.env.KORAPAY_REDIRECT_URL,
    metadata,
  });

  return response.data;
}


// VERIFY TRANSACTION
// Verify a transaction status directly from Korapay
async function verifyTransaction(reference) {
  const response = await korapay.get(`/charges/${reference}`);
  return response.data;
}


// VERIFY WEBHOOK SIGNATURE
function verifyWebhookSignature(payload, signature) {
  const hash = crypto
    .createHmac('sha256', KORAPAY_SECRET_KEY)
    .update(JSON.stringify(payload))
    .digest('hex');

  return hash === signature;
}

module.exports = {
  initiateCharge,
  verifyTransaction,
  verifyWebhookSignature,
};