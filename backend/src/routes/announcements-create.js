const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireAdvertiser } = require('../middleware/auth');
const { mergeCreateDataWithUserProfile } = require('../services/advertiserSearchProfile');
const { defaultAnnouncementStatus } = require('../config/contentApproval');
const { TERMS_VERSION } = require('../config/terms');
const { recordListingSecurityLog } = require('../services/listingSecurityLog');
const { safeRecordPublisherAnnouncementAudit } = require('../utils/safePublisherAudit');
const { getClientIp } = require('../utils/clientIp');
const { requireAdultVerified } = require('../middleware/requireAdultVerified');
const {
  nullAnnouncementPricingInData,
  stripAnnouncementPricing,
} = require('../utils/announcementPublicView');
const { deleteAnnouncementForUser } = require('../services/deleteAnnouncement');
const { validatePublisherContent } = require('../utils/moderation/contentFilter');
const { assertPhoneVerifiedForPublish } = require('../services/requireVerifiedPhone');
const { pickAdvertiserAnnouncementUpdate } = require('../utils/advertiserAnnouncementUpdate');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/announcements - Crea nuovo annuncio
router.post('/', authenticate, requireAdvertiser, requireAdultVerified, async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      category_id,
      city_id,
      title,
      description,
      stage_name,
      age,
      height,
      weight,
      hair_color,
      hair_length,
      eye_color,
      ethnicity,
      cup_size,
      language,
      nationality,
      smoker,
      price_30min,
      price_1hour,
      price_2hour,
      price_night,
      price_videochat,
      is_available_now,
      available_overnight,
      working_hours_start,
      working_hours_end,
      available_for,
      services,
      phone_visible,
      terms_accepted,
      terms_accepted_at,
      terms_version,
    } = req.body;

    if (!title || !category_id) {
      return res.status(400).json({ success: false, error: 'Titolo e categoria richiesti' });
    }

    const termsAccepted =
      terms_accepted === true ||
      (terms_accepted_at &&
        terms_accepted_at !== false &&
        terms_accepted_at !== 'false');
    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        error: 'Accettazione termini richiesta per pubblicare',
      });
    }

    const moderation = validatePublisherContent({
      title,
      description,
      stage_name,
    });
    if (!moderation.ok) {
      return res.status(400).json({ success: false, error: moderation.error });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        phone_visible: true,
        telegram_visible: true,
        phone_verified_at: true,
        phone_verified_e164: true,
      },
    });
    const phoneCheck = assertPhoneVerifiedForPublish(dbUser || {}, { phone_visible });
    if (!phoneCheck.ok) {
      return res.status(400).json({
        success: false,
        error: phoneCheck.error,
        code: phoneCheck.code,
      });
    }

    const acceptedAtIso =
      typeof terms_accepted_at === 'string' && terms_accepted_at.length > 0
        ? terms_accepted_at
        : new Date().toISOString();

    const createData = {
      user_id: userId,
      category_id,
      city_id: city_id || null,
      title,
      description: description || null,
      stage_name: stage_name || null,
      age: age ? parseInt(age) : null,
      height: height ? parseInt(height) : null,
      weight: weight ? parseInt(weight) : null,
      hair_color: hair_color || null,
      hair_length: hair_length || null,
      eye_color: eye_color || null,
      ethnicity: ethnicity || null,
      cup_size: cup_size || null,
      language: language || null,
      nationality: nationality || null,
      smoker: smoker !== undefined ? smoker : null,
      price_30min: null,
      price_1hour: null,
      price_2hour: null,
      price_night: null,
      price_videochat: null,
      is_available_now: is_available_now || false,
      available_overnight: available_overnight || false,
      working_hours_start: working_hours_start || null,
      working_hours_end: working_hours_end || null,
      available_for: available_for ? JSON.stringify(available_for) : null,
      services: services ? JSON.stringify(services) : null,
      phone_visible: phone_visible !== undefined ? phone_visible : true,
      status: defaultAnnouncementStatus(),
      uploader_ip: getClientIp(req),
      uploader_user_agent: req.headers['user-agent']
        ? String(req.headers['user-agent']).slice(0, 512)
        : null,
      terms_accepted_at: new Date(acceptedAtIso),
      terms_version: terms_version || TERMS_VERSION,
    };

    const mergedData = await mergeCreateDataWithUserProfile(prisma, userId, createData);

    const announcement = await prisma.announcement.create({
      data: mergedData,
      include: {
        category: true,
        city: true
      }
    });

    await safeRecordPublisherAnnouncementAudit(prisma, req, {
      announcementId: announcement.id,
      userId,
      termsAcceptedAt: acceptedAtIso,
      termsVersion: terms_version || TERMS_VERSION,
    });

    res.json({ success: true, data: stripAnnouncementPricing(announcement) });
  } catch (error) {
    console.error('Errore creazione annuncio:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/announcements/:id - Aggiorna annuncio
router.put('/:id', authenticate, requireAdvertiser, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Verifica che l'annuncio appartenga all'utente
    const existing = await prisma.announcement.findUnique({
      where: { id },
      select: { user_id: true }
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    if (existing.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }

    const {
      terms_accepted,
      terms_accepted_at,
      terms_version,
    } = req.body;

    const termsAccepted =
      terms_accepted === true ||
      (terms_accepted_at &&
        terms_accepted_at !== false &&
        terms_accepted_at !== 'false');
    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        error: 'Accettazione termini richiesta per salvare le modifiche',
      });
    }

    const acceptedAtIso =
      typeof terms_accepted_at === 'string' && terms_accepted_at.length > 0
        ? terms_accepted_at
        : new Date().toISOString();

    const updateData = pickAdvertiserAnnouncementUpdate(req.body);

    const moderation = validatePublisherContent({
      title: updateData.title,
      description: updateData.description,
      stage_name: updateData.stage_name,
    });
    if (!moderation.ok) {
      return res.status(400).json({ success: false, error: moderation.error });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        phone_visible: true,
        telegram_visible: true,
        phone_verified_at: true,
        phone_verified_e164: true,
      },
    });
    const phoneCheck = assertPhoneVerifiedForPublish(dbUser || {}, {
      phone_visible: updateData.phone_visible,
    });
    if (!phoneCheck.ok) {
      return res.status(400).json({
        success: false,
        error: phoneCheck.error,
        code: phoneCheck.code,
      });
    }

    // Converti array in JSON se necessario
    if (updateData.available_for && Array.isArray(updateData.available_for)) {
      updateData.available_for = JSON.stringify(updateData.available_for);
    }
    if (updateData.services && typeof updateData.services === 'object') {
      updateData.services = JSON.stringify(updateData.services);
    }

    updateData.uploader_ip = getClientIp(req);
    updateData.uploader_user_agent = req.headers['user-agent']
      ? String(req.headers['user-agent']).slice(0, 512)
      : null;
    updateData.terms_accepted_at = new Date(acceptedAtIso);
    updateData.terms_version = terms_version || TERMS_VERSION;

    const announcement = await prisma.announcement.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        city: true,
        media: true
      }
    });

    await recordListingSecurityLog(prisma, req, {
      announcementId: announcement.id,
      userId,
      termsAcceptedAt: acceptedAtIso,
      termsVersion: terms_version || TERMS_VERSION,
    });

    res.json({ success: true, data: stripAnnouncementPricing(announcement) });
  } catch (error) {
    console.error('Errore aggiornamento annuncio:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// DELETE /api/announcements/:id - (duplicato su create router; logica condivisa)
router.delete('/:id', authenticate, requireAdvertiser, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await deleteAnnouncementForUser(prisma, id, {
      userId: req.user.id,
      role: req.user.role,
    });

    if (!result.success) {
      return res.status(result.status).json({ success: false, error: result.error });
    }

    res.json({ success: true, message: 'Annuncio eliminato' });
  } catch (error) {
    console.error('Errore eliminazione annuncio:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;

