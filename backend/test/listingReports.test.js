const request = require('supertest');
const express = require('express');
const listingReports = require('../src/routes/listingReports');

jest.mock('@prisma/client', () => {
  const announcement = { findUnique: jest.fn() };
  const listingReport = { create: jest.fn(), count: jest.fn() };
  return {
    PrismaClient: jest.fn(() => ({
      announcement,
      listingReport,
    })),
  };
});

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/listing-reports', listingReports);

describe('Listing reports', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST richiede listing_id e reason valido', async () => {
    const res = await request(app).post('/api/listing-reports').send({ reason: 'altro' });
    expect(res.status).toBe(400);
  });

  test('POST crea segnalazione', async () => {
    prisma.announcement.findUnique.mockResolvedValue({ id: 'ann-1' });
    prisma.listingReport.count.mockResolvedValue(0);
    prisma.listingReport.create.mockResolvedValue({ id: 'rep-1', status: 'pending' });

    const res = await request(app)
      .post('/api/listing-reports')
      .set('x-forwarded-for', '203.0.113.10')
      .send({ listing_id: 'ann-1', reason: 'contenuto_illecito', details: 'test' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(prisma.listingReport.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          announcement_id: 'ann-1',
          reporter_ip: '203.0.113.10',
          reason: 'contenuto_illecito',
        }),
      })
    );
  });
});