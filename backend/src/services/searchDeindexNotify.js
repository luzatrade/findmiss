/**
 * Chiede al frontend Vercel di inviare URL_DELETED / IndexNow per un profilo rimosso dalla vetrina.
 * Richiede PUBLIC_SITE_URL (o FRONTEND_URL) e CRON_SECRET allineati a Vercel.
 */
async function notifySearchDeindex(announcementId) {
  const base = (
    process.env.PUBLIC_SITE_URL ||
    process.env.FRONTEND_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    ''
  ).replace(/\/$/, '');
  const secret = process.env.CRON_SECRET;
  if (!base || !secret || !announcementId) return;

  try {
    const res = await fetch(`${base}/api/cron/search-deindex`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ announcementId }),
    });
    if (!res.ok) {
      console.warn('search-deindex webhook:', res.status);
    }
  } catch (error) {
    console.warn('search-deindex webhook failed:', error.message);
  }
}

module.exports = { notifySearchDeindex };