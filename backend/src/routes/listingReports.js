const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { optionalAuth } = require('../middleware/auth');
const { LISTING_REPORT_REASONS } = require('../config/terms');
const { getClientIp } = require('../utils/clientIp');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/listing-reports — chiunque può segnalare (equivalente RLS INSERT)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const listingId = req.body.listing_id || req.body.announcement_id;
    const { reason, details } = req.body;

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
    const recentFromIp = await prisma.listingReport.count({
      where: {
        announcement_id: listingId,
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

    const report = await prisma.listingReport.create({
      data: {
        announcement_id: listingId,
        reporter_ip: reporterIp,
        reason,
        details: details ? String(details).slice(0, 2000) : null,
        status: 'pending',
      },
    });

    res.status(201).json({ success: true, data: { id: report.id, status: report.status } });
  } catch (error) {
    console.error('Errore listing report:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;