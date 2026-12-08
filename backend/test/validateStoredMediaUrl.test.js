const { validateStoredMediaUrl } = require('../src/utils/validateStoredMediaUrl');

describe('validateStoredMediaUrl Vercel Blob', () => {
  test('accepts public blob URL without remote HEAD', async () => {
    const result = await validateStoredMediaUrl(
      'https://abc123.public.blob.vercel-storage.com/findmiss/u1/images/x.jpg',
      { type: 'image' }
    );
    expect(result.ok).toBe(true);
  });
});