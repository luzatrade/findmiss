/**
 * Elimina un annuncio e le dipendenze che bloccano il DELETE (es. payments).
 * Consentito al proprietario o a un admin.
 */
async function deleteAnnouncementForUser(prisma, announcementId, { userId, role }) {
  const announcement = await prisma.announcement.findUnique({
    where: { id: announcementId },
    select: { id: true, user_id: true },
  });

  if (!announcement) {
    return { success: false, status: 404, error: 'Annuncio non trovato' };
  }

  const isAdmin = role === 'admin';
  if (announcement.user_id !== userId && !isAdmin) {
    return { success: false, status: 403, error: 'Non autorizzato' };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { announcement_id: announcementId },
      data: { announcement_id: null },
    });
    await tx.announcement.delete({ where: { id: announcementId } });
  });

  return { success: true };
}

module.exports = { deleteAnnouncementForUser };