import { WorkspaceRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { AnnouncementService } from './announcement.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    announcement: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn() },
    workspaceMember: { findUnique: jest.fn() },
    reaction: { findFirst: jest.fn(), create: jest.fn(), delete: jest.fn() },
    comment: { create: jest.fn() },
    user: { findUnique: jest.fn() },
  },
}));
jest.mock('../../helper/socketHelper', () => ({
  SocketHelper: { emitToWorkspace: jest.fn() },
}));
jest.mock('../../helper/emailHelper', () => ({
  EmailHelper: {
    handleMentions: jest.fn(),
    sendEmail: jest.fn(),
    getInvitationTemplate: jest.fn(),
  },
}));

const announcementFindUnique = prisma.announcement.findUnique as jest.Mock;
const announcementFindMany = prisma.announcement.findMany as jest.Mock;
const announcementCreate = prisma.announcement.create as jest.Mock;
const memberFindUnique = prisma.workspaceMember.findUnique as jest.Mock;
const reactionFindFirst = prisma.reaction.findFirst as jest.Mock;
const reactionCreate = prisma.reaction.create as jest.Mock;
const commentCreate = prisma.comment.create as jest.Mock;

describe('AnnouncementService authorization', () => {
  it('blocks listing announcements of a workspace the user is not in', async () => {
    memberFindUnique.mockResolvedValue(null);

    await expect(
      AnnouncementService.getWorkspaceAnnouncements('ws1', 'outsider')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(announcementFindMany).not.toHaveBeenCalled();
  });

  it('blocks cross-workspace announcement reactions', async () => {
    announcementFindUnique.mockResolvedValue({ workspaceId: 'ws1' });
    memberFindUnique.mockResolvedValue(null);

    await expect(
      AnnouncementService.addReaction('outsider', 'a1', '👍')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(reactionFindFirst).not.toHaveBeenCalled();
    expect(reactionCreate).not.toHaveBeenCalled();
  });

  it('blocks cross-workspace announcement comments', async () => {
    announcementFindUnique.mockResolvedValue({
      id: 'a1',
      workspaceId: 'ws1',
      authorId: 'owner',
      title: 'News',
    });
    memberFindUnique.mockResolvedValue(null);

    await expect(
      AnnouncementService.addComment('outsider', 'a1', 'hi')
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(commentCreate).not.toHaveBeenCalled();
  });

  it('blocks non-admin workspace members from publishing announcements', async () => {
    memberFindUnique.mockResolvedValue({
      userId: 'u1',
      workspaceId: 'ws1',
      role: WorkspaceRole.MEMBER,
    });

    await expect(
      AnnouncementService.createAnnouncement('u1', {
        title: 'News',
        content: 'Something important happened',
        workspaceId: 'ws1',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(announcementCreate).not.toHaveBeenCalled();
  });
});
