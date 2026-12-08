const { assertPhoneVerifiedForPublish } = require('../src/services/requireVerifiedPhone');

describe('assertPhoneVerifiedForPublish', () => {
  const originalSid = process.env.TWILIO_ACCOUNT_SID;

  beforeEach(() => {
    process.env.TWILIO_ACCOUNT_SID = 'AC_test';
    process.env.TWILIO_AUTH_TOKEN = 'token';
    process.env.TWILIO_VERIFY_SERVICE_SID = 'VA_test';
  });

  afterEach(() => {
    process.env.TWILIO_ACCOUNT_SID = originalSid;
  });

  test('allows when Twilio not configured', () => {
    delete process.env.TWILIO_ACCOUNT_SID;
    const result = assertPhoneVerifiedForPublish(
      { phone: null, phone_visible: true },
      {}
    );
    expect(result.ok).toBe(true);
  });

  test('requires verification when phone visible', () => {
    const result = assertPhoneVerifiedForPublish(
      {
        phone: '+393331234567',
        phone_visible: true,
        phone_verified_at: null,
        phone_verified_e164: null,
      },
      { phone_visible: true }
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PHONE_NOT_VERIFIED');
  });

  test('requires verification when only telegram visible', () => {
    const result = assertPhoneVerifiedForPublish(
      {
        phone: '+393331234567',
        phone_visible: false,
        telegram_visible: true,
        phone_verified_at: null,
        phone_verified_e164: null,
      },
      { phone_visible: false, telegram_visible: true }
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PHONE_NOT_VERIFIED');
  });

  test('passes when verified e164 matches', () => {
    const result = assertPhoneVerifiedForPublish(
      {
        phone: '+393331234567',
        phone_visible: true,
        phone_verified_at: new Date(),
        phone_verified_e164: '+393331234567',
      },
      { phone_visible: true }
    );
    expect(result.ok).toBe(true);
  });
});