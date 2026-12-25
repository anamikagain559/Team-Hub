import { User, UserRole } from '@prisma/client';
import prisma from '../../shared/prisma';
import { FileUploadHelper } from '../../helper/uploadHelper';
import { IUploadFile } from '../../types/file';
import { AppError } from '../../shared/AppError';

/**
 * Fetches current user profile from database
 */
const getMe = async (userId: string): Promise<Partial<User> | null> => {
  const result = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return result;
};

/**
 * Updates user profile including name and avatar
 * Handles Cloudinary upload if a file is provided
 */
const updateProfile = async (
  userId: string,
  payload: Partial<User>,
  file?: IUploadFile
): Promise<Partial<User>> => {
  // Only allow a user to edit their own display name (and avatar via upload).
  // Never allow role, email, password, or id changes through this endpoint.
  const updateData: { name?: string; avatar?: string } = {};
  if (payload && typeof payload === 'object' && payload.name !== undefined) {
    if (typeof payload.name !== 'string' || payload.name.trim().length < 2) {
      throw AppError.badRequest('Name must be at least 2 characters');
    }
    updateData.name = payload.name.trim();
  }

  // If file exists, upload to Cloudinary and set avatar
  if (file) {
    const uploadResponse = await FileUploadHelper.uploadToCloudinary(file);
    if (uploadResponse) {
      updateData.avatar = uploadResponse.secure_url;
    }
  }

  // Update user in database
  const result = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      role: true,
    },
  });

  return result;
};

/**
 * Retrieves users visible to the requester.
 * Platform admins can list all users; regular users only see people they
 * share an organization or workspace with (plus themselves).
 */
const getAllUsers = async (
  requester: { userId: string; role?: string }
): Promise<Partial<User>[]> => {
  const where =
    requester.role === UserRole.ADMIN
      ? undefined
      : {
          OR: [
            { id: requester.userId },
            {
              workspaces: {
                some: {
                  workspace: {
                    members: { some: { userId: requester.userId } },
                  },
                },
              },
            },
            {
              organizations: {
                some: {
                  organization: {
                    members: { some: { userId: requester.userId } },
                  },
                },
              },
            },
          ],
        };

  const result = await prisma.user.findMany({
    where,
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      role: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
  return result;
};

export const UserService = {
  getMe,
  updateProfile,
  getAllUsers,
};
