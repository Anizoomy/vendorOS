const axios = require('axios');
const crypto = require('crypto');

const KORAPAY_BASE_URL = process.env.KORAPAY_BASE_URL;
const KORAPAY_SECRET_KEY = process.env.KORAPAY_SECRET_KEY;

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
    try {
        // console.log('[KORAPAY AMOUNT]', Math.round(amount * 100));
        const response = await korapay.post('/charges/initialize', {
            amount : Math.round(amount * 100),
            currency,
            reference,
            notification_url: process.env.KORAPAY_WEBHOOK_URL,
            redirect_url: redirectUrl || process.env.KORAPAY_REDIRECT_URL,
            channels: channels || ['card', 'bank_transfer', 'pay_with_bank'],
            customer: {
                name: customerName,
                email: customerEmail,
            },
            metadata,
        });
        
        
        return response.data;

    } catch (err) {
        console.error('[KORAPAY ERROR]', JSON.stringify(err.response?.data, null, 2));
        const message = err.response?.data?.message || 'Korapay payment initiation failed.';
        const error = new Error(message);
        error.statusCode = err.response?.status || 500;
        throw error;
    }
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
        .update(JSON.stringify(payload.data))
        .digest('hex');

    return hash === signature;
}

module.exports = {
    initiateCharge,
    verifyTransaction,
    verifyWebhookSignature,
};