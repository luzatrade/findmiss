const express = require('express');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { authenticate } = require('../middleware/auth');
const { syncAnnouncementsWithUserProfile } = require('../services/advertiserSearchProfile');
const { validatePublisherContent } = require('../utils/moderation/contentFilter');
const { isAllowedRemoteMediaUrl } = require('../utils/remoteMediaUrl');
const { normalizePhoneE164, phonesMatchStored } = require('../utils/phoneE164');
const { normalizeExternalLinksInput } = require('../utils/externalLinks');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/users/profile - Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        nickname: true,
        phone: true,
        phone_visible: true,
        telegram_visible: true,
        external_links: true,
        external_links_visible: true,
        role: true,
        avatar_url: true,
        bio: true,
        advertiser_search_profile: true,
        is_verified: true,
        is_adult_verified: true,
        age_verified_at: true,
        phone_verified_at: true,
        phone_verified_e164: true,
        created_at: true,
        _count: {
          select: {
            announcements: true,
            reviews_written: true,
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Utente non trovato' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/users/profile - Update current user profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const {
      nickname,
      email,
      phone,
      phone_visible,
      telegram_visible,
      external_links,
      external_links_visible,
      bio,
      avatar_url,
      advertiser_search_profile,
    } = req.body;

    // Check if email is taken
    if (email && email !== req.user.email) {
      const existing = await prisma.user.findFirst({
        where: { email, id: { not: req.user.id } }
      });
      if (existing) {
        return res.status(400).json({ success: false, error: 'Email già in uso' });
      }
    }

    const moderation = validatePublisherContent({ bio, stage_name: nickname });
    if (!moderation.ok) {
      return res.status(400).json({ success: false, error: moderation.error });
    }

    if (avatar_url !== undefined) {
      if (!['advertiser', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: 'Solo gli inserzionisti possono caricare la foto profilo',
        });
      }
      if (avatar_url !== null && avatar_url !== '' && !isAllowedRemoteMediaUrl(avatar_url)) {
        return res.status(400).json({
          success: false,
          error: 'URL avatar non consentito (usa foto caricate dal sito)',
        });
      }
    }

    const current = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { phone: true, phone_verified_e164: true },
    });

    let normalizedExternalLinks;
    if (external_links !== undefined) {
      const parsed = normalizeExternalLinksInput(external_links);
      if (!parsed.ok) {
        return res.status(400).json({ success: false, error: parsed.error });
      }
      normalizedExternalLinks = parsed.value;
    }

    const data = {
      ...(nickname !== undefined && { nickname }),
      ...(email && { email }),
      ...(phone !== undefined && { phone }),
      ...(phone_visible !== undefined && { phone_visible: Boolean(phone_visible) }),
      ...(telegram_visible !== undefined && { telegram_visible: Boolean(telegram_visible) }),
      ...(external_links_visible !== undefined && {
        external_links_visible: Boolean(external_links_visible),
      }),
      ...(normalizedExternalLinks !== undefined && { external_links: normalizedExternalLinks }),
      ...(bio !== undefined && { bio }),
      ...(avatar_url !== undefined && { avatar_url: avatar_url || null }),
    };

    if (
      advertiser_search_profile !== undefined &&
      (req.user.role === 'advertiser' || req.user.role === 'admin')
    ) {
      data.advertiser_search_profile = advertiser_search_profile;
    }

    if (phone !== undefined && current) {
      const nextE164 = normalizePhoneE164(phone);
      const stillVerified =
        current.phone_verified_e164 &&
        nextE164 &&
        phonesMatchStored(current.phone_verified_e164, phone);
      if (!stillVerified) {
        data.phone_verified_at = null;
        data.phone_verified_e164 = null;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: {
        id: true,
        email: true,
        nickname: true,
        phone: true,
        phone_visible: true,
        telegram_visible: true,
        external_links: true,
        external_links_visible: true,
        role: true,
        avatar_url: true,
        bio: true,
        advertiser_search_profile: true,
        phone_verified_at: true,
        phone_verified_e164: true,
      }
    });

    if (req.user.role === 'advertiser' && advertiser_search_profile !== undefined) {
      await syncAnnouncementsWithUserProfile(prisma, req.user.id, advertiser_search_profile);
    }

    res.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// DELETE /api/users/account - Elimina il proprio account (utenti e inserzionisti)
router.delete('/account', authenticate, async (req, res) => {
  try {
    const { password } = req.body || {};

    if (!password) {
      return res.status(400).json({ success: false, error: 'Password richiesta per confermare' });
    }

    if (req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Per eliminare un account admin contatta il supporto tecnico',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, password_hash: true, avatar_url: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Utente non trovato' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Password non corretta' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.deleteMany({ where: { user_id: user.id } });
      await tx.emailToken.deleteMany({ where: { user_id: user.id } });
      await tx.user.delete({ where: { id: user.id } });
    });

    res.json({ success: true, message: 'Account eliminato' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/users/password - Change password
router.put('/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Password mancanti' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'La password deve avere almeno 6 caratteri' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Password attuale non corretta' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { password_hash: hashedPassword }
    });

    res.json({ success: true, message: 'Password aggiornata' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// GET /api/users/:id - Get public user profile
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        nickname: true,
        avatar_url: true,
        bio: true,
        is_verified: true,
        created_at: true,
        _count: {
          select: {
            announcements: { where: { status: 'active' } },
            reviews_written: true,
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Utente non trovato' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;
