const { PrismaClient } = require('@prisma/client');
const { resolvePremiumLevel } = require('../utils/premiumLevel');

const prisma = new PrismaClient();

function parseMetadata(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function fulfillPremiumPlanPayment(payment) {
  const meta = parseMetadata(payment.metadata);
  const planId = meta.plan_id;
  const announcementId = payment.announcement_id || meta.announcement_id;

  if (!planId || !announcementId) {
    throw new Error('Metadata piano incompleta');
  }

  const plan = await prisma.premiumPlan.findUnique({ where: { id: planId } });
  if (!plan) throw new Error('Piano non trovato');

  const announcement = await prisma.announcement.findFirst({
    where: { id: announcementId, user_id: payment.user_id },
  });
  if (!announcement) throw new Error('Annuncio non trovato');

  const planDurationDays = Number.parseInt(plan.duration, 10) || 30;
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setDate(expiresAt.getDate() + planDurationDays);
  const premiumLevel = resolvePremiumLevel(plan);

  await prisma.announcement.update({
    where: { id: announcementId },
    data: {
      premium_level: premiumLevel,
      plan_type: plan.plan_type,
      daily_exits: plan.daily_exits || 0,
      daily_exits_used: 0,
      plan_start_date: now,
      plan_end_date: expiresAt,
    },
  });

  return { premium_level: premiumLevel, expires_at: expiresAt };
}

async function fulfillBoostPayment(payment) {
  const meta = parseMetadata(payment.metadata);
  const announcementId = payment.announcement_id || meta.announcement_id;
  const boostSlug = meta.boost_type || meta.boost_slug;

  if (!announcementId) throw new Error('Annuncio mancante per boost');

  const announcement = await prisma.announcement.findFirst({
    where: { id: announcementId, user_id: payment.user_id },
  });
  if (!announcement) throw new Error('Annuncio non trovato');

  let durationHours = Number.parseInt(meta.duration_hours, 10) || 24;
  let isTopPageBoost = Boolean(meta.top_page_boost);

  if (boostSlug) {
    const boost = await prisma.boostOption.findFirst({
      where: { OR: [{ slug: boostSlug }, { id: boostSlug }] },
    });
    if (boost) {
      durationHours = boost.duration_hours || durationHours;
      isTopPageBoost = boost.slug === 'boost_week' || durationHours >= 168;
    }
  }

  const now = new Date();
  const boostExpiresAt = new Date(now);
  boostExpiresAt.setHours(boostExpiresAt.getHours() + durationHours);

  await prisma.announcement.update({
    where: { id: announcementId },
    data: {
      boost_active: true,
      boost_expires_at: boostExpiresAt,
      ...(isTopPageBoost
        ? { top_page_boost: true, top_page_expires_at: boostExpiresAt }
        : {}),
    },
  });

  return { boost_expires_at: boostExpiresAt };
}

async function fulfillCompletedPayment(paymentId) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new Error('Pagamento non trovato');
  if (payment.status === 'completed') {
    return { alreadyCompleted: true, payment };
  }

  const now = new Date();
  let fulfillment = {};

  if (payment.payment_type === 'premium_plan') {
    fulfillment = await fulfillPremiumPlanPayment(payment);
  } else if (payment.payment_type === 'top_page_boost') {
    fulfillment = await fulfillBoostPayment(payment);
  } else {
    throw new Error(`Tipo pagamento non gestito: ${payment.payment_type}`);
  }

  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: 'completed',
      completed_at: now,
    },
  });

  return { alreadyCompleted: false, payment, fulfillment };
}

module.exports = {
  fulfillCompletedPayment,
  fulfillPremiumPlanPayment,
  fulfillBoostPayment,
  parseMetadata,
};