const express = require('express');
const request = require('supertest');

jest.mock('../src/middleware/auth', () => {
  const actual = jest.requireActual('../src/middleware/auth');
  return {
    authenticate: (req, _res, next) => {
      req.user = { id: 'user-1', role: 'advertiser', is_adult_verified: true };
      next();
    },
    requireAdvertiser: actual.requireAdvertiser,
  };
});

jest.mock('@prisma/client', () => {
  const announcement = {
    id: 'ann-1',
    user_id: 'user-1',
    has_video: false,
    media: [],
  };
  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      announcement: {
        findUnique: jest.fn(async () => announcement),
        update: jest.fn(async () => announcement),
      },
      media: {
        updateMany: jest.fn(),
        create: jest.fn(async ({ data }) => ({ id: 'm1', ...data })),
      },
      listingSecurityLog: {
        create: jest.fn(async () => ({ id: 'log-1' })),
      },
    })),
  };
});

const uploadRoutes = require('../src/routes/upload');

describe('POST /media/register JSON body', () => {
  const app = express();
  app.use('/api/upload', uploadRoutes);

  test('parses JSON and registers blob URL', async () => {
    const res = await request(app)
      .post('/api/upload/media/register')
      .set('Content-Type', 'application/json')
      .send({
        announcement_id: 'ann-1',
        is_reel: false,
        terms_accepted: true,
        terms_accepted_at: new Date().toISOString(),
        terms_version: '1.1',
        items: [
          {
            url: 'https://abc123.public.blob.vercel-storage.com/findmiss/u1/images/x.jpg',
            thumbnail_url: 'https://abc123.public.blob.vercel-storage.com/findmiss/u1/images/x.jpg',
            type: 'image',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });
});