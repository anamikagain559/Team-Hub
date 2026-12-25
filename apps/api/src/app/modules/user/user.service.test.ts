import { UserRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { UserService } from './user.service';
import { FileUploadHelper } from '../../helper/uploadHelper';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
  },
}));
jest.mock('../../helper/uploadHelper', () => ({
  FileUploadHelper: {
    uploadToCloudinary: jest.fn(),
    upload: { single: jest.fn() },
  },
}));

const userUpdate = prisma.user.update as jest.Mock;
const userFindMany = prisma.user.findMany as jest.Mock;

describe('UserService authorization', () => {
  it('only updates allowed profile fields and ignores privilege escalation fields', async () => {
    userUpdate.mockResolvedValue({ id: 'u1', name: 'New Name' });

    await UserService.updateProfile('u1', {
      name: 'New Name',
      role: UserRole.ADMIN,
      email: 'evil@example.com',
      password: 'hacked',
      id: 'other-user',
    } as any);

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: { name: 'New Name' },
      })
    );
  });

  it('sets avatar only from an uploaded file', async () => {
    (FileUploadHelper.uploadToCloudinary as jest.Mock).mockResolvedValue({
      secure_url: 'https://cdn.example.com/avatar.png',
    });
    userUpdate.mockResolvedValue({ id: 'u1', avatar: 'https://cdn.example.com/avatar.png' });

    await UserService.updateProfile(
      'u1',
      { name: 'New Name', avatar: 'https://evil.example.com/x.png' },
      { path: '/tmp/x', originalname: 'x.png' } as any
    );

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          name: 'New Name',
          avatar: 'https://cdn.example.com/avatar.png',
        },
      })
    );
  });

  it('rejects an invalid name', async () => {
    await expect(
      UserService.updateProfile('u1', { name: 'x' })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it('scopes the user directory for regular members to shared tenants', async () => {
    userFindMany.mockResolvedValue([]);

    await UserService.getAllUsers({ userId: 'u1', role: UserRole.MEMBER });

    const args = userFindMany.mock.calls[0][0];
    expect(args.where).toBeDefined();
    expect(args.where.OR).toEqual(
      expect.arrayContaining([
        { id: 'u1' },
        expect.objectContaining({
          workspaces: expect.any(Object),
        }),
        expect.objectContaining({
          organizations: expect.any(Object),
        }),
      ])
    );
  });

  it('allows platform admins to list all users', async () => {
    userFindMany.mockResolvedValue([]);

    await UserService.getAllUsers({ userId: 'admin1', role: UserRole.ADMIN });

    expect(userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: undefined })
    );
  });
});
