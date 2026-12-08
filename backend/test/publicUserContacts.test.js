const { publicUserContacts } = require('../src/utils/publicUserContacts');

describe('publicUserContacts', () => {
  const user = {
    phone: '+393331234567',
    phone_visible: true,
    telegram_visible: true,
    external_links: ['https://example.com'],
    external_links_visible: true,
  };

  test('exposes phone and telegram when allowed', () => {
    const c = publicUserContacts(user, true);
    expect(c.phone).toBe('+393331234567');
    expect(c.telegram_phone).toBe('+393331234567');
    expect(c.external_links).toHaveLength(1);
  });

  test('telegram without public phone number', () => {
    const c = publicUserContacts(
      { ...user, phone_visible: false },
      false
    );
    expect(c.phone).toBeNull();
    expect(c.telegram_phone).toBe('+393331234567');
  });
});