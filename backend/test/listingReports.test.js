const request = require('supertest');
const express = require('express');
const listingReports = require('../src/routes/listingReports');

jest.mock('../src/services/resendEmail', () => ({
  sendListingQuarantineAlert: jest.fn().mockResolvedValue({ ok: true }),
}));

jest.mock('@prisma/client', () => {
  const contentReport = { create: jest.fn(), count: jest.fn(), findMany: jest.fn() };
  const announcement = { findUnique: jest.fn(), updateMany: jest.fn() };
  return {
    PrismaClient: jest.fn(() => ({
      contentReport,
      announcement,
    })),
  };
});

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { sendListingQuarantineAlert } = require('../src/services/resendEmail');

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
    prisma.contentReport.findMany.mockResolvedValue([{ reporter_ip: '1.2.3.4' }]);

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
    expect(prisma.announcement.updateMany).not.toHaveBeenCalled();
  });

  test('quarantines on second distinct pending IP', async () => {
    prisma.announcement.findUnique.mockResolvedValue({ id: 'ann-2' });
    prisma.contentReport.count.mockResolvedValue(0);
    prisma.contentReport.create.mockResolvedValue({ id: 'rep-2', status: 'pending' });
    prisma.contentReport.findMany.mockResolvedValue([
      { reporter_ip: '10.0.0.1' },
      { reporter_ip: '10.0.0.2' },
    ]);
    prisma.announcement.updateMany.mockResolvedValue({ count: 1 });

    const response = await request(app).post('/api/listing-reports').send({
      listing_id: 'ann-2',
      reason: 'spam_altro',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.quarantined).toBe(true);
    expect(prisma.announcement.updateMany).toHaveBeenCalledWith({
      where: { id: 'ann-2' },
      data: { status: 'pending' },
    });
    expect(sendListingQuarantineAlert).toHaveBeenCalled();
  });

  test('quarantines immediately on contenuto_illecito', async () => {
    prisma.announcement.findUnique.mockResolvedValue({ id: 'ann-3' });
    prisma.contentReport.count.mockResolvedValue(0);
    prisma.contentReport.create.mockResolvedValue({ id: 'rep-3', status: 'pending' });
    prisma.contentReport.findMany.mockResolvedValue([{ reporter_ip: '10.0.0.5' }]);
    prisma.announcement.updateMany.mockResolvedValue({ count: 1 });

    const response = await request(app).post('/api/listing-reports').send({
      listing_id: 'ann-3',
      reason: 'contenuto_illecito',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.quarantined).toBe(true);
    expect(prisma.announcement.updateMany).toHaveBeenCalled();
  });
});