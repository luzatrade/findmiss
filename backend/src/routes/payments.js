const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { getStripe, isStripeEnabled, checkoutUrls } = require('../services/stripeClient');
const { fulfillCompletedPayment } = require('../services/paymentFulfillment');

const router = express.Router();
const prisma = new PrismaClient();

function serializeMetadata(payload) {
  try {
    return JSON.stringify(payload || {});
  } catch (_) {
    return null;
  }
}

function toCents(amount) {
  return Math.max(0, Math.round(Number(amount) * 100));
}

async function stripeWebhookHandler(req, res) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!stripe || !webhookSecret) {
    return res.status(503).json({ success: false, error: 'Stripe non configurato' });
  }

  const signature = req.headers['stripe-signature'];
  if (!signature) {
    return res.status(400).json({ success: false, error: 'Firma mancante' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    console.error('Webhook Stripe firma non valida:', error.message);
    return res.status(400).json({ success: false, error: 'Firma webhook non valida' });
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const paymentId = session.metadata?.payment_id;
      if (paymentId) {
        await prisma.payment.updateMany({
          where: { id: paymentId, provider_payment_id: null },
          data: { provider_payment_id: session.id },
        });
        await fulfillCompletedPayment(paymentId);
      }
    }

    if (event.type === 'checkout.session.expired') {
      const session = event.data.object;
      const paymentId = session.metadata?.payment_id;
      if (paymentId) {
        await prisma.payment.updateMany({
          where: { id: paymentId, status: 'pending' },
          data: { status: 'failed' },
        });
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Errore gestione webhook Stripe:', error);
    res.status(500).json({ success: false, error: 'Errore elaborazione webhook' });
  }
}

router.post('/checkout', authenticate, async (req, res) => {
  try {
    if (!isStripeEnabled()) {
      return res.status(503).json({
        success: false,
        error: 'Pagamenti Stripe non configurati sul server',
      });
    }

    const stripe = getStripe();
    const {
      payment_type,
      plan_id,
      announcement_id,
      boost_type,
      boost_slug,
    } = req.body;

    if (!payment_type || !announcement_id) {
      return res.status(400).json({
        success: false,
        error: 'payment_type e announcement_id sono richiesti',
      });
    }

    const announcement = await prisma.announcement.findFirst({
      where: { id: announcement_id, user_id: req.user.id },
    });
    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    let amount = 0;
    let currency = 'EUR';
    let productName = 'FindMiss';
    let metadata = {
      payment_type,
      user_id: req.user.id,
      announcement_id,
    };

    if (payment_type === 'premium_plan') {
      if (!plan_id) {
        return res.status(400).json({ success: false, error: 'plan_id richiesto' });
      }
      const plan = await prisma.premiumPlan.findFirst({
        where: { id: plan_id, is_active: true },
      });
      if (!plan) {
        return res.status(404).json({ success: false, error: 'Piano non trovato' });
      }
      amount = Number(plan.price);
      currency = plan.currency || 'EUR';
      productName = `Piano ${plan.name}`;
      metadata = {
        ...metadata,
        plan_id: plan.id,
        plan_name: plan.name,
        plan_type: plan.plan_type,
        duration_days: plan.duration,
      };
    } else if (payment_type === 'top_page_boost') {
      const boostKey = boost_slug || boost_type;
      if (!boostKey) {
        return res.status(400).json({ success: false, error: 'boost_type richiesto' });
      }
      const boost = await prisma.boostOption.findFirst({
        where: {
          is_active: true,
          OR: [{ slug: boostKey }, { id: boostKey }],
        },
      });
      if (!boost) {
        return res.status(404).json({ success: false, error: 'Boost non trovato' });
      }
      amount = Number(boost.price);
      productName = boost.name;
      metadata = {
        ...metadata,
        boost_type: boost.slug,
        boost_slug: boost.slug,
        duration_hours: boost.duration_hours,
        top_page_boost: boost.slug === 'boost_week' || boost.duration_hours >= 168,
      };
    } else {
      return res.status(400).json({ success: false, error: 'payment_type non supportato' });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Importo non valido per Stripe Checkout',
      });
    }

    const cents = toCents(amount);
    if (cents < 50) {
      return res.status(400).json({
        success: false,
        error: 'Importo minimo €0,50 per pagamento con carta',
      });
    }

    const payment = await prisma.payment.create({
      data: {
        user_id: req.user.id,
        announcement_id,
        amount,
        currency,
        payment_type,
        status: 'pending',
        payment_provider: 'stripe',
        plan_details:
          payment_type === 'premium_plan'
            ? serializeMetadata({
                plan_id: metadata.plan_id,
                duration_days: metadata.duration_days,
              })
            : null,
        metadata: serializeMetadata(metadata),
      },
    });

    const { success, cancel } = checkoutUrls();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: cents,
            product_data: {
              name: productName,
            },
          },
        },
      ],
      success_url: `${success}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancel,
      metadata: {
        payment_id: payment.id,
        user_id: req.user.id,
        payment_type,
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { provider_payment_id: session.id },
    });

    res.json({
      success: true,
      data: {
        session_id: session.id,
        url: session.url,
        payment_id: payment.id,
      },
    });
  } catch (error) {
    console.error('Errore checkout Stripe:', error);
    res.status(500).json({ success: false, error: 'Errore creazione checkout' });
  }
});

router.get('/history', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where: { user_id: req.user.id },
        orderBy: { created_at: 'desc' },
        skip,
        take: parseInt(limit, 10),
        include: {
          announcement: {
            select: { id: true, title: true, stage_name: true },
          },
        },
      }),
      prisma.payment.count({ where: { user_id: req.user.id } }),
    ]);

    res.json({
      success: true,
      data: payments.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const payment = await prisma.payment.findFirst({
      where: { id, user_id: req.user.id },
      include: {
        announcement: {
          select: { id: true, title: true, stage_name: true },
        },
      },
    });

    if (!payment) {
      return res.status(404).json({ success: false, error: 'Pagamento non trovato' });
    }

    res.json({
      success: true,
      data: { ...payment, amount: Number(payment.amount) },
    });
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;
module.exports.stripeWebhookHandler = stripeWebhookHandler;