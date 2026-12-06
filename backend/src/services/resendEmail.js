const { LEGAL_CONTACT_EMAIL } = require('../config/legal')

function getFromAddress() {
  return (
    process.env.RESEND_FROM_EMAIL ||
    process.env.EMAIL_FROM ||
    'Find Miss <onboarding@resend.dev>'
  );
}

function getFrontendBase() {
  const raw =
    process.env.FRONTEND_URL ||
    process.env.PUBLIC_SITE_URL ||
    'https://www.findmiss.it';
  return String(raw).replace(/\/$/, '');
}

function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

async function sendResendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info('[email:dev] To:', to, subject);
      if (text) console.info(text);
      return { ok: true, dev: true };
    }
    return { ok: false, error: 'Servizio email non configurato' };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: getFromAddress(),
      to: [to],
      subject,
      html,
      text: text || undefined,
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Resend error:', res.status, body);
    return { ok: false, error: body?.message || 'Invio email fallito' };
  }

  return { ok: true, id: body.id };
}

function verificationEmailHtml(verifyUrl, nickname) {
  const name = nickname || 'utente';
  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
      <h1 style="color:#ec4899">Find Miss</h1>
      <p>Ciao ${escapeHtml(name)},</p>
      <p>Conferma il tuo indirizzo email per attivare l'account, ti ricordiamo che il servizio è riservato ai maggiorenni e che in seguito sarà richiesta una verifica dell'identità:</p>
      <p><a href="${verifyUrl}" style="display:inline-block;background:#ec4899;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600">Verifica email</a></p>
      <p style="font-size:13px;color:#666">Oppure copia questo link nel browser:<br>${verifyUrl}</p>
      <p style="font-size:12px;color:#999">Il link scade tra 24 ore.</p>
      <p style="font-size:11px;color:#999;margin-top:20px;border-top:1px solid #eee;padding-top:12px">
        Servizio riservato ai maggiorenni. Regolamento: ${getFrontendBase()}/termini-e-condizioni ·
        Privacy: ${getFrontendBase()}/privacy-policy · Contatto: ${LEGAL_CONTACT_EMAIL}
      </p>
    </div>
  `;
}

function resetPasswordEmailHtml(resetUrl) {
  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
      <h1 style="color:#ec4899">Find Miss</h1>
      <p>Hai richiesto il reset della password.</p>
      <p><a href="${resetUrl}" style="display:inline-block;background:#ec4899;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600">Imposta nuova password</a></p>
      <p style="font-size:13px;color:#666">Se non hai richiesto tu il reset, ignora questa email.</p>
      <p style="font-size:12px;color:#999">Il link scade tra 1 ora.</p>
      <p style="font-size:11px;color:#999;margin-top:20px;border-top:1px solid #eee;padding-top:12px">
        Contatto: ${LEGAL_CONTACT_EMAIL} · ${getFrontendBase()}/privacy-policy
      </p>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendVerificationEmail(user, rawToken) {
  const verifyUrl = `${getFrontendBase()}/auth/verify-email?token=${encodeURIComponent(rawToken)}`;
  const name = user.nickname || 'utente';
  const bodyText =
    `Ciao ${name},\n\n` +
    "Conferma il tuo indirizzo email per attivare l'account, ti ricordiamo che il servizio è riservato ai maggiorenni e che in seguito sarà richiesta una verifica dell'identità:\n\n" +
    `Verifica email: ${verifyUrl}\n\n` +
    'Il link scade tra 24 ore.\n\n' +
    `Regolamento: ${getFrontendBase()}/termini-e-condizioni · Privacy: ${getFrontendBase()}/privacy-policy · Contatto: ${LEGAL_CONTACT_EMAIL}`;
  return sendResendEmail({
    to: user.email,
    subject: 'Verifica la tua email — Find Miss',
    html: verificationEmailHtml(verifyUrl, user.nickname),
    text: bodyText,
  });
}

async function sendPasswordResetEmail(user, rawToken) {
  const resetUrl = `${getFrontendBase()}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
  return sendResendEmail({
    to: user.email,
    subject: 'Reset password — Find Miss',
    html: resetPasswordEmailHtml(resetUrl),
    text: `Reset password: ${resetUrl}`,
  });
}

const LISTING_QUARANTINE_TO = 'support@findmiss.it';

function listingQuarantineAlertHtml({ announcementId, reason, reportId }) {
  const adminHint = `${getFrontendBase()}/admin/segnalazioni`;
  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
      <h1 style="color:#ec4899;font-size:18px">Quarantena annuncio (DSA)</h1>
      <p>Un annuncio è stato messo in <strong>pending</strong> in attesa di revisione.</p>
      <ul style="font-size:14px;line-height:1.5">
        <li><strong>Annuncio:</strong> ${escapeHtml(announcementId)}</li>
        <li><strong>Motivo segnalazione:</strong> ${escapeHtml(reason)}</li>
        <li><strong>Report ID:</strong> ${escapeHtml(reportId)}</li>
      </ul>
      <p style="font-size:13px;color:#666">Pannello segnalazioni: ${adminHint}</p>
    </div>
  `;
}

async function sendListingQuarantineAlert({ announcementId, reason, reportId }) {
  return sendResendEmail({
    to: LISTING_QUARANTINE_TO,
    subject: `[Find Miss] Annuncio in quarantena — ${announcementId}`,
    html: listingQuarantineAlertHtml({ announcementId, reason, reportId }),
    text:
      `Annuncio ${announcementId} impostato a pending.\n` +
      `Motivo: ${reason}\nReport: ${reportId}\n`,
  });
}

module.exports = {
  getFrontendBase,
  isEmailConfigured,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendListingQuarantineAlert,
  sendResendEmail,
};