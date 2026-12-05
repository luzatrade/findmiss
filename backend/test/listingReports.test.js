const request = require('supertest');
const express = require('express');
const listingReports = require('../src/routes/listingReports');

jest.mock('@prisma/client', () => {
  const contentReport = { create: jest.fn(), count: jest.fn() };
  const announcement = { findUnique: jest.fn() };
  return {
    PrismaClient: jest.fn(() => ({
      contentReport,
      announcement,
    })),
  };
});

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/listing-reports', listingReports);

describe('Content reports API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST creates content_reports row with profile_id', async () => {
    prisma.announcement.findUnique.mockResolvedValue({ id: 'ann-1' });
    prisma.contentReport.count.mockResolvedValue(0);
    prisma.contentReport.create.mockResolvedValue({ id: 'rep-1', status: 'pending' });

    const response = await request(app).post('/api/listing-reports').send({
      listing_id: 'ann-1',
      reason: 'spam_altro',
      details: 'test note',
    });

    expect(response.status).toBe(201);
    expect(prisma.contentReport.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          profile_id: 'ann-1',
          reason: 'spam_altro',
          notes: 'test note',
          status: 'pending',
        }),
      })
    );
  });
});