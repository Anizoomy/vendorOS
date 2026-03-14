const { BrevoClient } = require('@getbrevo/brevo');

//Brevo Client Setup
const client = new BrevoClient({ apiKey: process.env.BREVO_API_KEY });

//OTP Content Maps 
const otpSubjects = {
  EMAIL_VERIFICATION: 'Verify your VendorOS account',
  FORGOT_PASSWORD: 'Reset your VendorOS password',
  CHANGE_PASSWORD: 'Confirm your password change',
};

const otpIntros = {
  EMAIL_VERIFICATION: 'Thanks for signing up! Use the code below to verify your email address.',
  FORGOT_PASSWORD: 'We received a request to reset your password. Use the code below.',
  CHANGE_PASSWORD: 'You requested a password change. Enter this code to confirm.',
};

//Send OTP Email 
async function sendOtpEmail(to, otp, purpose) {
  const subject = otpSubjects[purpose];
  const intro   = otpIntros[purpose];
  const expires = process.env.OTP_EXPIRES_MINUTES || 10;

   await client.transactionalEmails.sendTransacEmail({
    sender: { name: 'VendorOS', email: process.env.EMAIL_FROM },
    to: [{ email: to }],
    subject,
    htmlContent: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"></head>
      <body style="margin:0;padding:0;background:#f4f4f4;font-family:sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:40px 0;">
              <table width="480" cellpadding="0" cellspacing="0"
                style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

                <!-- Header -->
                <tr>
                  <td style="background:#0A0A08;padding:24px 32px;">
                    <span style="font-size:20px;font-weight:800;color:#E8C84A;">VendorOS</span>
                  </td>
                </tr>

                <!-- Body -->
                <tr>
                  <td style="padding:36px 32px;">
                    <h2 style="margin:0 0 12px;color:#0A0A08;font-size:18px;">${subject}</h2>
                    <p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 28px;">${intro}</p>

                    <!-- OTP Box -->
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="background:#F7F6F2;border-radius:10px;padding:24px;">
                          <p style="margin:0 0 8px;font-size:11px;color:#999;letter-spacing:2px;text-transform:uppercase;">
                            Your OTP Code
                          </p>
                          <p style="margin:0;font-size:42px;font-weight:800;letter-spacing:12px;color:#0A0A08;font-family:monospace;">
                            ${otp}
                          </p>
                        </td>
                      </tr>
                    </table>

                    <p style="color:#888;font-size:12px;margin:24px 0 0;line-height:1.6;">
                      This code expires in <strong>${expires} minutes</strong>.<br>
                      Do not share it with anyone.<br><br>
                      If you did not request this, you can safely ignore this email.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background:#F7F6F2;padding:16px 32px;text-align:center;">
                    <p style="margin:0;color:#aaa;font-size:11px;">
                      © ${new Date().getFullYear()} VendorOS · Built for Nigerian vendors
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
}

module.exports = { sendOtpEmail };