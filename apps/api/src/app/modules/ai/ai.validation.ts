import { z } from 'zod';

const workspaceSummary = z.object({
  body: z.object({
    workspaceId: z.string().trim().min(1, 'Workspace ID is required'),
  }),
});

export const AiValidation = {
  workspaceSummary,
};
