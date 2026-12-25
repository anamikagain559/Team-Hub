import { NextFunction, Request, Response } from 'express';
import { WorkspaceRole } from '@prisma/client';
import { assertWorkspaceMember } from '../shared/authorization';

const workspaceAuth = (...allowedRoles: WorkspaceRole[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      // Workspace ID can be in params, body, or query
      const workspaceId =
        (req.params.workspaceId as string) ||
        (req.body?.workspaceId as string) ||
        (req.query?.workspaceId as string);

      const member = await assertWorkspaceMember(
        userId,
        workspaceId,
        allowedRoles.length ? allowedRoles : undefined
      );

      req.workspaceMember = member;
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default workspaceAuth;
