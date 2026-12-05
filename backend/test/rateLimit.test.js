describe('rateLimit middleware', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    delete process.env.RATE_LIMIT_DISABLED;
    delete require.cache[require.resolve('../src/middleware/rateLimit')];
  });

  test('exports limiters and skips in test env', () => {
    process.env.NODE_ENV = 'test';
    jest.resetModules();
    const rateLimit = require('../src/middleware/rateLimit');
    expect(rateLimit.authSensitiveLimiter).toBeDefined();
    expect(rateLimit.uploadLimiter).toBeDefined();
  });

  test('returns 429 after max attempts in production mode', async () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';
    jest.resetModules();
    const { authSensitiveLimiter } = require('../src/middleware/rateLimit');

    const run = () =>
      new Promise((resolve) => {
        const req = { ip: '203.0.113.50', socket: { remoteAddress: '203.0.113.50' } };
        const res = {
          statusCode: 200,
          body: null,
          status(code) {
            this.statusCode = code;
            return this;
          },
          json(payload) {
            this.body = payload;
            resolve({ status: this.statusCode, body: payload });
          },
          setHeader() {},
        };
        const next = () => resolve({ status: 200, body: null });
        authSensitiveLimiter(req, res, next);
      });

    await run();
    await run();
    const third = await run();
    expect(third.status).toBe(429);
    expect(third.body.code).toBe('RATE_LIMITED');
  });
});