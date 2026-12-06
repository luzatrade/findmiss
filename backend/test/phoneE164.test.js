const { normalizePhoneE164, phonesMatchStored } = require('../src/utils/phoneE164');

describe('phoneE164', () => {
  test('normalizes Italian mobile', () => {
    expect(normalizePhoneE164('333 1234567')).toBe('+393331234567');
    expect(normalizePhoneE164('+39 333 1234567')).toBe('+393331234567');
  });

  test('phonesMatchStored', () => {
    expect(phonesMatchStored('+393331234567', '333 1234567')).toBe(true);
    expect(phonesMatchStored('+393331234567', '+393339999999')).toBe(false);
  });
});