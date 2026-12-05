const { deleteAnnouncementForUser } = require('../src/services/deleteAnnouncement');

describe('deleteAnnouncementForUser', () => {
  const announcementId = 'ann-1';
  const ownerId = 'user-owner';
  const adminId = 'user-admin';

  function mockPrisma({ owner = ownerId, exists = true } = {}) {
    const tx = {
      payment: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
      announcement: { delete: jest.fn().mockResolvedValue({ id: announcementId }) },
    };
    const prisma = {
      announcement: {
        findUnique: jest.fn().mockResolvedValue(
          exists ? { id: announcementId, user_id: owner } : null
        ),
      },
      $transaction: jest.fn(async (fn) => fn(tx)),
    };
    return { prisma, tx };
  }

  it('denies non-owner non-admin', async () => {
    const { prisma } = mockPrisma();
    const result = await deleteAnnouncementForUser(prisma, announcementId, {
      userId: 'other',
      role: 'advertiser',
    });
    expect(result.success).toBe(false);
    expect(result.status).toBe(403);
  });

  it('allows admin to delete any announcement', async () => {
    const { prisma, tx } = mockPrisma();
    const result = await deleteAnnouncementForUser(prisma, announcementId, {
      userId: adminId,
      role: 'admin',
    });
    expect(result.success).toBe(true);
    expect(tx.payment.updateMany).toHaveBeenCalled();
    expect(tx.announcement.delete).toHaveBeenCalledWith({ where: { id: announcementId } });
  });

  it('allows owner to delete own announcement', async () => {
    const { prisma, tx } = mockPrisma();
    const result = await deleteAnnouncementForUser(prisma, announcementId, {
      userId: ownerId,
      role: 'advertiser',
    });
    expect(result.success).toBe(true);
    expect(tx.announcement.delete).toHaveBeenCalled();
  });
});