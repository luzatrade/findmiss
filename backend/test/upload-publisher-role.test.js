const express = require('express');
const request = require('supertest');

jest.mock('../src/middleware/auth', () => {
  const actual = jest.requireActual('../src/middleware/auth');
  return {
    authenticate: (req, _res, next) => {
      req.user = { id: 'user-1', role: 'user' };
      next();
    },
    requireAdvertiser: actual.requireAdvertiser,
  };
});

const uploadRoutes = require('../src/routes/upload');

describe('upload routes — solo inserzionisti', () => {
  const app = express();
  app.use('/api/upload', uploadRoutes);

  test('POST /media/register rifiuta utenti visitatore', async () => {
    const res = await request(app)
      .post('/api/upload/media/register')
      .set('Content-Type', 'application/json')
      .send({
        announcement_id: 'ann-1',
        items: [{ url: 'https://x.public.blob.vercel-storage.com/a.jpg', type: 'image' }],
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});