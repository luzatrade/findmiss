const express = require('express');
const request = require('supertest');

jest.mock('@prisma/client', () => {
  const state = {
    announcement: { id: 'ann-1', status: 'pending', user_id: 'u1', has_video: false, media: [] },
    updateCalls: [],
  };

  const prisma = {
    announcement: {
      findUnique: jest.fn(async ({ where, include }) => {
        if (where.id !== 'ann-1') return null;
        const base = {
          id: 'ann-1',
          user_id: 'u1',
          status: state.announcement.status,
          has_video: state.announcement.has_video,
        };
        if (include?.media) {
          return { ...base, media: [] };
        }
        if (include === undefined || include === null) {
          return { status: state.announcement.status };
        }
        return base;
      }),
      update: jest.fn(async ({ where, data }) => {
        state.updateCalls.push({ where, data });
        if (where.id === 'ann-1') {
          Object.assign(state.announcement, data);
        }
        return state.announcement;
      }),
    },
    media: {
      updateMany: jest.fn(),
      create: jest.fn(async ({ data }) => ({ id: 'm1', ...data })),
    },
    $transaction: jest.fn(),
  };

  return {
    PrismaClient: jest.fn(() => prisma),
    __state: state,
    __prisma: prisma,
  };
});

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { id: 'u1', role: 'advertiser', is_adult_verified: true };
    next();
  },
  requireAdvertiser: (_req, _res, next) => next(),
}));

jest.mock('../src/utils/publisherTerms', () => ({
  rejectIfPublisherTermsMissing: () => ({
    ok: true,
    termsAcceptedAt: new Date().toISOString(),
    termsVersion: '1.1',
  }),
}));

jest.mock('../src/services/listingSecurityLog', () => ({
  recordListingSecurityLog: jest.fn(),
}));

jest.mock('../src/utils/remoteMediaUrl', () => ({
  isAllowedRemoteMediaUrl: () => true,
}));

const uploadRouter = require('../src/routes/upload');
const { __state, __prisma } = require('@prisma/client');

const app = express();
app.use(express.json());
app.use('/upload', uploadRouter);

describe('reel upload pubblica nel feed', () => {
  beforeEach(() => {
    __state.announcement.status = 'pending';
    __state.updateCalls = [];
    jest.clearAllMocks();
  });

  test('POST /upload/media/register con is_reel attiva annuncio pending', async () => {
    const res = await request(app)
      .post('/upload/media/register')
      .send({
        announcement_id: 'ann-1',
        is_reel: true,
        terms_accepted: true,
        terms_accepted_at: new Date().toISOString(),
        terms_version: '1.1',
        items: [
          {
            url: 'https://blob.vercel-storage.com/findmiss/videos/test.mp4',
            type: 'video',
            duration_seconds: 12,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.published_to_reels).toBe(true);

    const statusUpdate = __state.updateCalls.find((c) => c.data?.status === 'active');
    expect(statusUpdate).toBeTruthy();
    expect(__prisma.media.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ is_reel: true, type: 'video' }),
      })
    );
  });
});