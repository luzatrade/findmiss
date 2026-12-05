const { resolvePremiumLevel } = require('../src/utils/premiumLevel');

describe('resolvePremiumLevel', () => {
  test('classifies vip by name', () => {
    expect(resolvePremiumLevel({ name: 'Piano VIP', price: 50, daily_exits: 2 })).toBe('vip');
  });

  test('classifies premium by price', () => {
    expect(resolvePremiumLevel({ name: 'Mensile', price: 39, daily_exits: 0 })).toBe('premium');
  });
});