const { normalizeExternalLinksInput } = require('../src/utils/externalLinks');

describe('normalizeExternalLinksInput', () => {
  test('accepts up to 3 https urls', () => {
    const r = normalizeExternalLinksInput(['https://a.com', 'https://b.com/path']);
    expect(r.ok).toBe(true);
    expect(r.value).toHaveLength(2);
  });

  test('rejects http', () => {
    const r = normalizeExternalLinksInput(['http://evil.com']);
    expect(r.ok).toBe(false);
  });

  test('rejects more than 3', () => {
    const r = normalizeExternalLinksInput([
      'https://1.com',
      'https://2.com',
      'https://3.com',
      'https://4.com',
    ]);
    expect(r.ok).toBe(false);
  });
});