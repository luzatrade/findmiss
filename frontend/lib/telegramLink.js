/** Link Telegram al numero (stesso numero verificato del profilo). */
export function buildTelegramPhoneUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return null
  const plus = phone.trim().startsWith('+') ? '+' : ''
  return `https://t.me/${plus}${digits}`
}