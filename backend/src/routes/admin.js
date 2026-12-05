const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { resetAllContent } = require('../services/resetContent');
const {
  generateTotpSecret,
  buildOtpAuthUrl,
  buildQrDataUrl,
  verifyTotpCode,
} = require('../services/totp');
const { verifyPassword } = require('../services/authTokens');

const router = express.Router();
const prisma = new PrismaClient();
const ADMIN_SETUP_SECRET = process.env.ADMIN_SETUP_SECRET || '';

function safeSecretEqual(input, expected) {
  if (!input || !expected) return false;
  const a = Buffer.from(String(input));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const requireAdmin = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Non autenticato' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Accesso riservato agli admin' });
  }

  next();
};

// ==========================================
// ENDPOINT TEMPORANEO: Crea Admin (da rimuovere dopo uso)
// ==========================================

// POST /api/admin/create-admin - Crea account admin (TEMPORANEO - rimuovere dopo uso)
router.post('/create-admin', async (req, res) => {
  try {
    if (!ADMIN_SETUP_SECRET) {
      return res.status(503).json({
        success: false,
        error: 'Bootstrap admin non configurato'
      });
    }

    const providedSecret = req.headers['x-admin-setup-secret'] || req.body?.setup_secret;
    if (!safeSecretEqual(providedSecret, ADMIN_SETUP_SECRET)) {
      return res.status(401).json({
        success: false,
        error: 'Secret bootstrap non valido'
      });
    }

    const { email, password, nickname } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email e password richieste' 
      });
    }

    // Verifica se esiste già
    const existing = await prisma.user.findUnique({
      where: { email }
    });

    const passwordHash = await bcrypt.hash(password, 10);
    const finalNickname = nickname || 'Admin';

    if (existing) {
      // Aggiorna account esistente
      await prisma.user.update({
        where: { email },
        data: {
          password_hash: passwordHash,
          role: 'admin',
          is_verified: true,
          is_active: true,
          nickname: finalNickname
        }
      });
      
      return res.json({ 
        success: true, 
        message: 'Account aggiornato a admin',
        data: { email, nickname: finalNickname }
      });
    } else {
      // Crea nuovo account
      const user = await prisma.user.create({
        data: {
          email,
          password_hash: passwordHash,
          nickname: finalNickname,
          role: 'admin',
          is_verified: true,
          is_active: true
        }
      });
      
      return res.json({ 
        success: true, 
        message: 'Account admin creato con successo',
        data: { email, nickname: finalNickname }
      });
    }
  } catch (error) {
    console.error('Errore creazione admin:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ==========================================
// STATISTICHE
// ==========================================

// GET /api/admin/stats - Statistiche generali
router.get('/stats', authenticate, requireAdmin, async (req, res) => {
  try {
    const [
      totalAnnouncements,
      totalUsers,
      activeAnnouncements,
      pendingAnnouncements,
      totalPayments
    ] = await Promise.all([
      prisma.announcement.count(),
      prisma.user.count(),
      prisma.announcement.count({ where: { status: 'active' } }),
      prisma.announcement.count({ where: { status: 'pending' } }),
      prisma.payment.aggregate({ _sum: { amount: true } })
    ]);

    res.json({
      success: true,
      data: {
        totalAnnouncements,
        totalUsers,
        activeAnnouncements,
        pendingAnnouncements,
        totalRevenue: totalPayments._sum.amount || 0
      }
    });
  } catch (error) {
    console.error('Errore stats:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// ==========================================
// PIANI PREMIUM
// ==========================================

// GET /api/admin/plans - Lista piani
router.get('/plans', authenticate, requireAdmin, async (req, res) => {
  try {
    const plans = await prisma.premiumPlan.findMany({
      orderBy: { price: 'asc' }
    });
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/plans - Crea piano
router.post('/plans', authenticate, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      plan_type,
      duration,
      duration_days,
      price,
      currency,
      daily_exits,
      features,
      is_active
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Nome piano richiesto' });
    }
    
    const plan = await prisma.premiumPlan.create({
      data: {
        name,
        plan_type: plan_type || 'monthly',
        duration: Number.parseInt(duration ?? duration_days, 10) || 30,
        price: parseFloat(price) || 0,
        currency: currency || 'EUR',
        daily_exits: Number.parseInt(daily_exits, 10) || 0,
        features: typeof features === 'string' ? features : JSON.stringify(features || []),
        is_active: is_active !== false
      }
    });
    
    res.json({ success: true, data: plan });
  } catch (error) {
    console.error('Errore creazione piano:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/plans/:id - Modifica piano
router.put('/plans/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      plan_type,
      duration,
      duration_days,
      price,
      currency,
      daily_exits,
      features,
      is_active
    } = req.body;
    
    const plan = await prisma.premiumPlan.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(plan_type && { plan_type }),
        ...((duration !== undefined || duration_days !== undefined) && {
          duration: Number.parseInt(duration ?? duration_days, 10) || 30
        }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(currency !== undefined && { currency }),
        ...(daily_exits !== undefined && { daily_exits: Number.parseInt(daily_exits, 10) || 0 }),
        ...(features !== undefined && {
          features: typeof features === 'string' ? features : JSON.stringify(features || [])
        }),
        ...(is_active !== undefined && { is_active })
      }
    });
    
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// DELETE /api/admin/plans/:id - Elimina piano
router.delete('/plans/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.premiumPlan.delete({ where: { id } });
    res.json({ success: true, message: 'Piano eliminato' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// ==========================================
// CODICI SCONTO
// ==========================================

// GET /api/admin/discount-codes - Lista codici
router.get('/discount-codes', authenticate, requireAdmin, async (req, res) => {
  try {
    const codes = await prisma.discountCode.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: codes });
  } catch (error) {
    // Se tabella non esiste, ritorna array vuoto
    res.json({ success: true, data: [] });
  }
});

// POST /api/admin/discount-codes - Crea codice
router.post('/discount-codes', authenticate, requireAdmin, async (req, res) => {
  try {
    const { code, discount_percent, discount_amount, max_uses, expires_at, applies_to } = req.body;
    
    if (!code) {
      return res.status(400).json({ success: false, error: 'Codice richiesto' });
    }

    const discountCode = await prisma.discountCode.create({
      data: {
        code: code.toUpperCase(),
        discount_percent: discount_percent ? parseInt(discount_percent) : null,
        discount_amount: discount_amount ? parseFloat(discount_amount) : null,
        max_uses: max_uses ? parseInt(max_uses) : null,
        used_count: 0,
        expires_at: expires_at ? new Date(expires_at) : null,
        applies_to: applies_to || 'all', // all, premium, boost
        is_active: true
      }
    });
    
    res.json({ success: true, data: discountCode });
  } catch (error) {
    console.error('Errore creazione codice:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, error: 'Codice già esistente' });
    }
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/discount-codes/:id - Modifica codice
router.put('/discount-codes/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active, max_uses, expires_at } = req.body;
    
    const code = await prisma.discountCode.update({
      where: { id },
      data: {
        ...(is_active !== undefined && { is_active }),
        ...(max_uses !== undefined && { max_uses: parseInt(max_uses) }),
        ...(expires_at !== undefined && { expires_at: expires_at ? new Date(expires_at) : null })
      }
    });
    
    res.json({ success: true, data: code });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// DELETE /api/admin/discount-codes/:id - Elimina codice
router.delete('/discount-codes/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.discountCode.delete({ where: { id } });
    res.json({ success: true, message: 'Codice eliminato' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// ==========================================
// BOOST OPTIONS
// ==========================================

function slugifyBoostName(name) {
  return String(name || 'boost')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'boost';
}

router.get('/boost-options', authenticate, requireAdmin, async (req, res) => {
  try {
    const boosts = await prisma.boostOption.findMany({
      orderBy: [{ sort_order: 'asc' }, { price: 'asc' }],
    });
    res.json({ success: true, data: boosts });
  } catch (error) {
    console.error('Errore lista boost:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.post('/boost-options', authenticate, requireAdmin, async (req, res) => {
  try {
    const {
      slug,
      name,
      description,
      price,
      duration_hours,
      multiplier,
      icon,
      is_active,
      sort_order,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Nome boost richiesto' });
    }

    const finalSlug = (slug || slugifyBoostName(name)).toLowerCase();

    const boost = await prisma.boostOption.create({
      data: {
        slug: finalSlug,
        name,
        description: description || null,
        price: parseFloat(price) || 0,
        duration_hours: Number.parseInt(duration_hours, 10) || 24,
        multiplier: parseFloat(multiplier) || 1.5,
        icon: icon || null,
        is_active: is_active !== false,
        sort_order: Number.parseInt(sort_order, 10) || 0,
      },
    });

    res.json({ success: true, data: boost });
  } catch (error) {
    console.error('Errore creazione boost:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, error: 'Slug boost già esistente' });
    }
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.put('/boost-options/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      slug,
      name,
      description,
      price,
      duration_hours,
      multiplier,
      icon,
      is_active,
      sort_order,
    } = req.body;

    const boost = await prisma.boostOption.update({
      where: { id },
      data: {
        ...(slug !== undefined && { slug: String(slug).toLowerCase() }),
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(duration_hours !== undefined && {
          duration_hours: Number.parseInt(duration_hours, 10) || 24,
        }),
        ...(multiplier !== undefined && { multiplier: parseFloat(multiplier) || 1.5 }),
        ...(icon !== undefined && { icon }),
        ...(is_active !== undefined && { is_active }),
        ...(sort_order !== undefined && { sort_order: Number.parseInt(sort_order, 10) || 0 }),
      },
    });

    res.json({ success: true, data: boost });
  } catch (error) {
    console.error('Errore aggiornamento boost:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.delete('/boost-options/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.boostOption.delete({ where: { id } });
    res.json({ success: true, message: 'Boost eliminato' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/discount-codes/validate - Valida codice (per frontend)
router.post('/discount-codes/validate', async (req, res) => {
  try {
    const { code, type } = req.body; // type: premium, boost
    const normalizedType = type || 'all';
    
    const discountCode = await prisma.discountCode.findFirst({
      where: {
        code: code.toUpperCase(),
        is_active: true,
        AND: [
          {
            OR: [
              { expires_at: null },
              { expires_at: { gt: new Date() } }
            ]
          },
          {
            OR: [
              { applies_to: 'all' },
              { applies_to: normalizedType }
            ]
          }
        ]
      }
    });
    
    if (!discountCode) {
      return res.status(404).json({ success: false, error: 'Codice non valido o scaduto' });
    }
    
    if (discountCode.max_uses && discountCode.used_count >= discountCode.max_uses) {
      return res.status(400).json({ success: false, error: 'Codice esaurito' });
    }
    
    res.json({
      success: true,
      data: {
        discount_percent: discountCode.discount_percent,
        discount_amount: discountCode.discount_amount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// ==========================================
// GESTIONE ANNUNCI
// ==========================================

// GET /api/admin/announcements - Lista tutti gli annunci
router.get('/announcements', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const where = status ? { status } : {};
    
    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { created_at: 'desc' },
        include: {
          user: { select: { id: true, email: true, nickname: true } },
          city: { select: { name: true } },
          category: { select: { name: true } },
          media: { take: 1 }
        }
      }),
      prisma.announcement.count({ where })
    ]);
    
    res.json({
      success: true,
      data: announcements,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/announcements/:id/status - Approva / sospendi / rifiuta
router.put('/announcements/:id/status', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['active', 'pending', 'paused', 'suspended', 'expired', 'removed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: 'Stato non valido' });
    }

    const announcement = await prisma.announcement.update({
      where: { id },
      data: { status },
      include: {
        user: { select: { id: true, email: true, nickname: true } },
        city: { select: { name: true } },
        category: { select: { name: true } },
        media: { take: 1 },
      },
    });

    res.json({ success: true, data: announcement });
  } catch (error) {
    console.error('Errore aggiornamento stato annuncio admin:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/announcements/:id/verify - Verifica annuncio
router.put('/announcements/:id/verify', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified } = req.body;
    
    const announcement = await prisma.announcement.update({
      where: { id },
      data: { is_verified: is_verified !== false }
    });
    
    res.json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/announcements/:id/vip - Imposta VIP
router.put('/announcements/:id/vip', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_vip } = req.body;
    
    const announcement = await prisma.announcement.update({
      where: { id },
      data: { is_vip: is_vip !== false }
    });
    
    res.json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// ==========================================
// GESTIONE UTENTI
// ==========================================

// GET /api/admin/users - Lista utenti
router.get('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const { role, page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const where = role ? { role } : {};
    
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          email: true,
          nickname: true,
          role: true,
          is_active: true,
          is_verified: true,
          created_at: true,
          _count: { select: { announcements: true } }
        }
      }),
      prisma.user.count({ where })
    ]);
    
    res.json({
      success: true,
      data: users,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/users/:id/role - Cambia ruolo utente
router.put('/users/:id/role', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    
    if (!['user', 'advertiser', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Ruolo non valido' });
    }
    
    const user = await prisma.user.update({
      where: { id },
      data: { role }
    });
    
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PUT /api/admin/users/:id/ban - Banna/sbanna utente
router.put('/users/:id/ban', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    
    const user = await prisma.user.update({
      where: { id },
      data: { is_active: is_active !== false }
    });
    
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// GET /api/admin/2fa/status
router.get('/2fa/status', authenticate, requireAdmin, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { totp_enabled: true, email: true },
    });

    res.json({
      success: true,
      data: {
        enabled: Boolean(user?.totp_enabled),
        email: user?.email,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/2fa/setup - genera QR code Authenticator
router.post('/2fa/setup', authenticate, requireAdmin, async (req, res) => {
  try {
    const secret = generateTotpSecret();
    const otpAuthUrl = buildOtpAuthUrl(req.user.email, secret);
    const qrCodeDataUrl = await buildQrDataUrl(otpAuthUrl);

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        totp_secret: secret,
        totp_enabled: false,
      },
    });

    res.json({
      success: true,
      data: {
        secret,
        otpAuthUrl,
        qrCodeDataUrl,
      },
    });
  } catch (error) {
    console.error('Errore setup 2FA:', error);
    res.status(500).json({ success: false, error: 'Errore setup Authenticator' });
  }
});

// POST /api/admin/2fa/enable
router.post('/2fa/enable', authenticate, requireAdmin, async (req, res) => {
  try {
    const { code } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!user?.totp_secret) {
      return res.status(400).json({ success: false, error: 'Avvia prima la configurazione 2FA' });
    }

    if (!verifyTotpCode(user.totp_secret, code)) {
      return res.status(401).json({ success: false, error: 'Codice Authenticator non valido' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { totp_enabled: true },
    });

    res.json({ success: true, message: 'Authenticator attivato' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/2fa/disable
router.post('/2fa/disable', authenticate, requireAdmin, async (req, res) => {
  try {
    const { code, password } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!user?.totp_enabled || !user?.totp_secret) {
      return res.status(400).json({ success: false, error: '2FA non attivo' });
    }

    if (!password || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ success: false, error: 'Password non valida' });
    }

    if (!verifyTotpCode(user.totp_secret, code)) {
      return res.status(401).json({ success: false, error: 'Codice Authenticator non valido' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        totp_enabled: false,
        totp_secret: null,
      },
    });

    res.json({ success: true, message: 'Authenticator disattivato' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/reset-content - Svuota annunci, media, utenti non admin
router.post('/reset-content', authenticate, requireAdmin, async (req, res) => {
  try {
    const { confirm } = req.body || {};
    if (confirm !== 'RESET_ALL_CONTENT') {
      return res.status(400).json({
        success: false,
        error: 'Conferma richiesta: { "confirm": "RESET_ALL_CONTENT" }',
      });
    }

    const result = await resetAllContent(prisma);

    res.json({
      success: true,
      message: 'Contenuti resettati. Admin preservati.',
      data: result,
    });
  } catch (error) {
    console.error('Errore reset contenuti:', error);
    res.status(500).json({ success: false, error: error.message || 'Errore server' });
  }
});

// GET /api/admin/listing-reports
router.get('/listing-reports', authenticate, requireAdmin, async (req, res) => {
  try {
    const status = req.query.status;
    const take = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const where = status ? { status: String(status) } : {};

    const reports = await prisma.contentReport.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take,
      include: {
        announcement: {
          select: { id: true, title: true, stage_name: true, status: true },
        },
      },
    });

    res.json({ success: true, data: reports });
  } catch (error) {
    console.error('Errore listing reports admin:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// GET /api/admin/listing-reports/summary — annunci con segnalazioni pending raggruppate
router.get('/listing-reports/summary', authenticate, requireAdmin, async (req, res) => {
  try {
    const reportStatus = String(req.query.status || 'pending');
    const grouped = await prisma.contentReport.groupBy({
      by: ['profile_id'],
      where: { status: reportStatus },
      _count: { _all: true },
    });

    if (grouped.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const ids = grouped.map((g) => g.profile_id);
    const [announcements, recentReports] = await Promise.all([
      prisma.announcement.findMany({
        where: { id: { in: ids } },
        include: {
          media: { take: 1, orderBy: { position: 'asc' } },
          user: { select: { id: true, email: true, nickname: true, is_active: true } },
          city: { select: { name: true } },
        },
      }),
      prisma.contentReport.findMany({
        where: { profile_id: { in: ids }, status: reportStatus },
        orderBy: { created_at: 'desc' },
      }),
    ]);

    const annById = Object.fromEntries(announcements.map((a) => [a.id, a]));
    const latestReasonByAnn = {};
    for (const r of recentReports) {
      if (!latestReasonByAnn[r.profile_id]) {
        latestReasonByAnn[r.profile_id] = r;
      }
    }

    const data = grouped
      .map((g) => {
        const announcement = annById[g.profile_id];
        if (!announcement) return null;
        const latest = latestReasonByAnn[g.profile_id];
        const reporterIps = recentReports
          .filter((r) => r.profile_id === g.profile_id)
          .map((r) => r.reporter_ip)
          .filter(Boolean);
        return {
          announcement,
          report_count: g._count._all,
          latest_reason: latest?.reason || null,
          latest_details: latest?.notes || null,
          latest_report_at: latest?.created_at || null,
          reporter_ips: [...new Set(reporterIps)],
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.report_count - a.report_count);

    res.json({ success: true, data });
  } catch (error) {
    console.error('Errore listing reports summary:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/listing-reports/takedown — oscura annuncio e chiude segnalazioni pending
router.post('/listing-reports/takedown', authenticate, requireAdmin, async (req, res) => {
  try {
    const announcementId = req.body.announcement_id || req.body.listing_id;
    if (!announcementId) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: announcementId },
      select: { id: true },
    });
    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    const [, reports] = await prisma.$transaction([
      prisma.announcement.update({
        where: { id: announcementId },
        data: { status: 'removed' },
      }),
      prisma.contentReport.updateMany({
        where: { profile_id: announcementId, status: 'pending' },
        data: { status: 'removed', resolved_at: new Date() },
      }),
    ]);

    res.json({
      success: true,
      data: { announcement_id: announcementId, status: 'removed', closed_reports: reports.count },
    });
  } catch (error) {
    console.error('Errore takedown listing:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/listing-reports/suspend-owner — blocca inserzionista e oscura tutti gli annunci
router.post('/listing-reports/suspend-owner', authenticate, requireAdmin, async (req, res) => {
  try {
    const announcementId = req.body.announcement_id || req.body.listing_id;
    if (!announcementId) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: announcementId },
      select: { id: true, user_id: true },
    });
    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    const ownerAnnouncements = await prisma.announcement.findMany({
      where: { user_id: announcement.user_id },
      select: { id: true },
    });
    const ownerAnnouncementIds = ownerAnnouncements.map((a) => a.id);

    const [user, annRemoved, reports] = await prisma.$transaction([
      prisma.user.update({
        where: { id: announcement.user_id },
        data: { is_active: false },
      }),
      prisma.announcement.updateMany({
        where: { user_id: announcement.user_id },
        data: { status: 'removed' },
      }),
      prisma.contentReport.updateMany({
        where: {
          profile_id: { in: ownerAnnouncementIds },
          status: 'pending',
        },
        data: { status: 'removed' },
      }),
    ]);

    res.json({
      success: true,
      data: {
        announcement_id: announcementId,
        user_id: user.id,
        user_is_active: user.is_active,
        announcements_removed: annRemoved.count,
        closed_reports: reports.count,
      },
    });
  } catch (error) {
    console.error('Errore suspend owner:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/admin/listing-reports/dismiss — archivia segnalazioni (falso positivo)
router.post('/listing-reports/dismiss', authenticate, requireAdmin, async (req, res) => {
  try {
    const announcementId = req.body.announcement_id || req.body.listing_id;
    if (!announcementId) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }

    const reports = await prisma.contentReport.updateMany({
      where: { profile_id: announcementId, status: 'pending' },
      data: { status: 'dismissed', resolved_at: new Date() },
    });

    res.json({
      success: true,
      data: { announcement_id: announcementId, dismissed_reports: reports.count },
    });
  } catch (error) {
    console.error('Errore dismiss listing reports:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// PATCH /api/admin/listing-reports/:id
router.patch('/listing-reports/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = new Set(['pending', 'removed', 'dismissed']);
    if (!allowed.has(status)) {
      return res.status(400).json({ success: false, error: 'status non valido' });
    }

    const updated = await prisma.contentReport.update({
      where: { id },
      data: {
        status,
        resolved_at: status === 'pending' ? null : new Date(),
      },
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Errore update listing report:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// GET /api/admin/listing-security-logs
router.get('/listing-security-logs', authenticate, requireAdmin, async (req, res) => {
  try {
    const listingId = req.query.listing_id || req.query.announcement_id;
    const take = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const where = listingId ? { announcement_id: String(listingId) } : {};

    const logs = await prisma.listingSecurityLog.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take,
      include: {
        announcement: { select: { id: true, title: true, status: true } },
        user: { select: { id: true, email: true, nickname: true } },
      },
    });

    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Errore listing security logs:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;
