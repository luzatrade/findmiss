const { pickAdvertiserAnnouncementUpdate } = require('../src/utils/advertiserAnnouncementUpdate');

describe('pickAdvertiserAnnouncementUpdate', () => {
  test('keeps only advertiser-editable fields', () => {
    const out = pickAdvertiserAnnouncementUpdate({
      title: 'T',
      description: 'D',
      is_vip: true,
      premium_level: 9,
      boost_active: true,
      price_1hour: 100,
      status: 'active',
    });
    expect(out).toEqual({
      title: 'T',
      description: 'D',
    });
  });
});