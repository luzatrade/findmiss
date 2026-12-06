const twilio = require('twilio');

function isTwilioVerifyConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID
  );
}

function getTwilioClient() {
  if (!isTwilioVerifyConfigured()) {
    const err = new Error('TWILIO_NOT_CONFIGURED');
    err.code = 'TWILIO_NOT_CONFIGURED';
    throw err;
  }
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

function verifyServiceSid() {
  return process.env.TWILIO_VERIFY_SERVICE_SID;
}

async function startPhoneVerification(e164) {
  const client = getTwilioClient();
  return client.verify.v2.services(verifyServiceSid()).verifications.create({
    to: e164,
    channel: 'sms',
  });
}

async function checkPhoneVerification(e164, code) {
  const client = getTwilioClient();
  return client.verify.v2.services(verifyServiceSid()).verificationChecks.create({
    to: e164,
    code: String(code).trim(),
  });
}

module.exports = {
  isTwilioVerifyConfigured,
  startPhoneVerification,
  checkPhoneVerification,
};