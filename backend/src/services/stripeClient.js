const Stripe = require('stripe');

let stripeSingleton = null;

function isStripeEnabled() {
  const key = process.env.STRIPE_SECRET_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}

function getStripe() {
  if (!isStripeEnabled()) return null;
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(process.env.STRIPE_SECRET_KEY.trim());
  }
  return stripeSingleton;
}

function checkoutUrls() {
  const frontend =
    process.env.FRONTEND_URL ||
    process.env.STRIPE_SUCCESS_URL?.replace(/\?.*$/, '') ||
    'https://www.findmiss.it';
  const base = frontend.replace(/\/$/, '');
  return {
    success: process.env.STRIPE_SUCCESS_URL || `${base}/payments?status=success`,
    cancel: process.env.STRIPE_CANCEL_URL || `${base}/payments?status=cancel`,
  };
}

module.exports = { getStripe, isStripeEnabled, checkoutUrls };