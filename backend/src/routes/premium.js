const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { isStripeEnabled } = require('../services/stripeClient');
const { fulfillCompletedPayment } = require('../services/paymentFulfillment');
const { resolvePremiumLevel } = require('../utils/premiumLevel');

const router = express.Router();
const prisma = new PrismaClient();

function serializeMetadata(payload) {
  try {
    return JSON.stringify(payload || {});
  } catch (_) {
    return null;
  }
}

function stripeCheckoutRequired(res) {
  return res.status(400).json({
    success: false,
    code: 'STRIPE_CHECKOUT_REQUIRED',
    error: 'Usa POST /api/payments/checkout per pagare con Stripe',
  });
}

// GET /api/premium-plans - Get all premium plans
router.get('/', async (req, res) => {
  try {
    const plans = await prisma.premiumPlan.findMany({
      where: { is_active: true },
      orderBy: { price: 'asc' }
    });

    res.json({
      success: true,
      data: plans.map((plan) => ({
        ...plan,
        price: Number(plan.price),
      })),
    });
  } catch (error) {
    console.error('Error fetching premium plans:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

function serializeBoostOption(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    duration_hours: row.duration_hours,
    multiplier: row.multiplier,
    icon: row.icon,
    is_active: row.is_active,
    sort_order: row.sort_order,
  };
}

// GET /api/boost-options/boosts - Opzioni boost attive (pubblico)
router.get('/boosts', async (req, res) => {
  try {
    const boosts = await prisma.boostOption.findMany({
      where: { is_active: true },
      orderBy: [{ sort_order: 'asc' }, { price: 'asc' }],
    });

    res.json({ success: true, data: boosts.map(serializeBoostOption) });
  } catch (error) {
    console.error('Error fetching boost options:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/premium-plans/subscribe - Subscribe to a plan
router.post('/subscribe', authenticate, async (req, res) => {
  try {
    const { plan_id, announcement_id } = req.body;

    if (!plan_id || !announcement_id) {
      return res.status(400).json({
        success: false,
        error: 'plan_id e announcement_id sono richiesti'
      });
    }

    const plan = await prisma.premiumPlan.findUnique({
      where: { id: plan_id }
    });

    if (!plan) {
      return res.status(404).json({ success: false, error: 'Piano non trovato' });
    }

    const planPrice = Number(plan.price) || 0;
    if (isStripeEnabled() && planPrice > 0) {
      return stripeCheckoutRequired(res);
    }

    const announcement = await prisma.announcement.findFirst({
      where: { id: announcement_id, user_id: req.user.id }
    });

    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    const planDurationDays = Number.parseInt(plan.duration, 10) || 30;

    const payment = await prisma.payment.create({
      data: {
        user_id: req.user.id,
        announcement_id,
        amount: plan.price,
        currency: plan.currency || 'EUR',
        payment_type: 'premium_plan',
        status: 'pending',
        payment_provider: 'demo',
        metadata: serializeMetadata({
          plan_id: plan.id,
          plan_name: plan.name,
          announcement_id,
          plan_type: plan.plan_type,
          duration_days: planDurationDays,
        }),
      },
    });

    const { fulfillment } = await fulfillCompletedPayment(payment.id);

    res.json({
      success: true,
      data: {
        payment_id: payment.id,
        announcement_id,
        premium_level: fulfillment.premium_level,
        expires_at: fulfillment.expires_at,
      },
    });
  } catch (error) {
    console.error('Error subscribing to plan:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/premium-plans/boost - Apply boost to announcement
router.post('/boost', authenticate, async (req, res) => {
  try {
    if (isStripeEnabled()) {
      return stripeCheckoutRequired(res);
    }

    const { announcement_id, boost_type } = req.body;

    if (!announcement_id) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }

    const announcement = await prisma.announcement.findFirst({
      where: { id: announcement_id, user_id: req.user.id }
    });

    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    const boostKey = boost_type || req.body.boost_option_id || req.body.boost_slug;
    if (!boostKey) {
      return res.status(400).json({ success: false, error: 'boost_type richiesto' });
    }

    const legacyMap = {
      '24h': 'boost_24h',
      weekly: 'boost_week',
      boost_24h: 'boost_24h',
      boost_week: 'boost_week',
      highlight: 'highlight',
    };
    const lookupSlug = legacyMap[boostKey] || boostKey;

    const boost = await prisma.boostOption.findFirst({
      where: {
        is_active: true,
        OR: [{ slug: lookupSlug }, { id: lookupSlug }],
      },
    });

    if (!boost) {
      return res.status(404).json({ success: false, error: 'Boost non trovato' });
    }

    const payment = await prisma.payment.create({
      data: {
        user_id: req.user.id,
        announcement_id,
        amount: Number(boost.price),
        payment_type: 'top_page_boost',
        status: 'pending',
        payment_provider: 'demo',
        metadata: serializeMetadata({
          boost_type: boost.slug,
          boost_option_id: boost.id,
          duration_hours: boost.duration_hours,
          announcement_id,
          top_page_boost: boost.slug === 'boost_week' || boost.duration_hours >= 168,
        }),
      },
    });

    const { fulfillment } = await fulfillCompletedPayment(payment.id);

    res.json({
      success: true,
      data: {
        payment_id: payment.id,
        boost_expires_at: fulfillment.boost_expires_at,
      },
    });
  } catch (error) {
    console.error('Error applying boost:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;
