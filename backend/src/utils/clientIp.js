function firstPublicIp(value) {
  if (!value || typeof value !== 'string') return null;
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
  return parts[0] || null;
}

function getClientIp(req) {
  if (!req) return null;
  const forwarded = firstPublicIp(req.headers['x-forwarded-for']);
  if (forwarded) return forwarded;
  const realIp = firstPublicIp(req.headers['x-real-ip']);
  if (realIp) return realIp;
  if (req.ip) return String(req.ip).replace(/^::ffff:/, '');
  return null;
}

module.exports = { getClientIp };