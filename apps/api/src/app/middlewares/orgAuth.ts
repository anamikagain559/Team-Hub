import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import prisma from '../shared/prisma';

const orgAuth = (...allowedRoles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      const organizationId =
        (req.params.organizationId as string) ||
        req.body?.organizationId ||
        (req.query?.organizationId as string);

      if (!userId) {
        return res.status(httpStatus.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized access',
        });
      }

      if (!organizationId) {
        return res.status(httpStatus.BAD_REQUEST).json({
          success: false,
          message: 'Organization ID is required',
        });
      }

      const member = await prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!member) {
        return res.status(httpStatus.FORBIDDEN).json({
          success: false,
          message: 'You are not a member of this organization',
        });
      }

      if (allowedRoles.length && !allowedRoles.includes(member.role)) {
        return res.status(httpStatus.FORBIDDEN).json({
          success: false,
          message: `Forbidden: Requires ${allowedRoles.join(' or ')} role in this organization`,
        });
      }

      req.orgMember = member;
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default orgAuth;
