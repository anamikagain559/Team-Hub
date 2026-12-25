import prisma from '../../shared/prisma';
import { NotificationService } from './notification.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    notification: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  },
}));

const notificationFindUnique = prisma.notification.findUnique as jest.Mock;
const notificationUpdate = prisma.notification.update as jest.Mock;

describe('NotificationService authorization', () => {
  it("blocks marking another user's notification as read", async () => {
    notificationFindUnique.mockResolvedValue({ id: 'n1', userId: 'owner' });

    await expect(
      NotificationService.markAsRead('n1', 'other-user')
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(notificationUpdate).not.toHaveBeenCalled();
  });

  it('allows the owner to mark their notification as read', async () => {
    notificationFindUnique.mockResolvedValue({ id: 'n1', userId: 'u1' });
    notificationUpdate.mockResolvedValue({ id: 'n1', isRead: true });

    const result = await NotificationService.markAsRead('n1', 'u1');
    expect(result.isRead).toBe(true);
    expect(notificationUpdate).toHaveBeenCalledWith({
      where: { id: 'n1' },
      data: { isRead: true },
    });
  });
});
