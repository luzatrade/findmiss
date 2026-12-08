const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { optionalAuth } = require('../middleware/auth');
const { LISTING_REPORT_REASONS } = require('../config/terms');
const { getClientIp } = require('../utils/clientIp');
const { sendListingQuarantineAlert } = require('../services/resendEmail');
const { notifySearchDeindex } = require('../services/searchDeindexNotify');

const router = express.Router();
const prisma = new PrismaClient();

const SERIOUS_REPORT_REASONS = new Set(['contenuto_illecito', 'violazione_diritti']);

function reporterUserAgent(req) {
  if (!req?.headers['user-agent']) return null;
  return String(req.headers['user-agent']).slice(0, 512);
}

async function countDistinctPendingReporterIps(profileId) {
  const pending = await prisma.contentReport.findMany({
    where: { profile_id: profileId, status: 'pending' },
    select: { reporter_ip: true },
  });
  const ips = new Set();
  for (const row of pending) {
    if (row.reporter_ip) ips.add(row.reporter_ip);
  }
  return ips.size;
}

async function maybeQuarantineListing(profileId, reason, reportId) {
  const serious = SERIOUS_REPORT_REASONS.has(reason);
  const distinctIps = await countDistinctPendingReporterIps(profileId);
  const shouldQuarantine = serious || distinctIps >= 2;
  if (!shouldQuarantine) return false;

  await prisma.announcement.updateMany({
    where: { id: profileId },
    data: { status: 'pending' },
  });

  try {
    await sendListingQuarantineAlert({
      announcementId: profileId,
      reason,
      reportId,
    });
  } catch (emailErr) {
    console.error('Quarantine alert email failed:', emailErr);
  }

  notifySearchDeindex(profileId);

  return true;
}

// POST /api/listing-reports — segnalazione DSA (tabella content_reports)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const listingId = req.body.listing_id || req.body.announcement_id || req.body.profile_id;
    const { reason } = req.body;
    const notes = req.body.notes ?? req.body.details ?? null;

    if (!listingId) {
      return res.status(400).json({ success: false, error: 'listing_id richiesto' });
    }
    if (!reason || !LISTING_REPORT_REASONS.has(reason)) {
      return res.status(400).json({
        success: false,
        error:
          'reason non valido (nudita_vietate, contenuto_illecito, violazione_diritti, spam_altro)',
      });
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: listingId },
      select: { id: true },
    });
    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    const reporterIp = getClientIp(req);
    const recentFromIp = await prisma.contentReport.count({
      where: {
        profile_id: listingId,
        reporter_ip: reporterIp,
        created_at: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    });
    if (recentFromIp >= 5) {
      return res.status(429).json({
        success: false,
        error: 'Troppe segnalazioni per questo annuncio. Riprova più tardi.',
      });
    }

    const report = await prisma.contentReport.create({
      data: {
        profile_id: listingId,
        reporter_ip: reporterIp,
        user_agent: reporterUserAgent(req),
        reason,
        notes: notes ? String(notes).slice(0, 2000) : null,
        status: 'pending',
      },
    });

    const quarantined = await maybeQuarantineListing(listingId, reason, report.id);

    res.status(201).json({
      success: true,
      data: { id: report.id, status: report.status, quarantined },
    });
  } catch (error) {
    console.error('Errore content report:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;