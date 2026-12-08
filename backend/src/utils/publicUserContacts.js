/**
 * Campi contatto utente esposti sulla scheda annuncio (privacy).
 */
function publicUserContacts(user, announcementPhoneVisible = true) {
  const annShow = announcementPhoneVisible !== false;
  const userShowPhone = user?.phone_visible !== false;
  const phone = user?.phone || null;
  const showCallWhatsapp = annShow && userShowPhone && phone;

  const showTelegram = Boolean(user?.telegram_visible) && phone;
  const showLinks =
    Boolean(user?.external_links_visible) &&
    Array.isArray(user?.external_links) &&
    user.external_links.length > 0;

  return {
    phone: showCallWhatsapp ? phone : null,
    telegram_phone: showTelegram ? phone : null,
    external_links: showLinks ? user.external_links : [],
  };
}

module.exports = { publicUserContacts };