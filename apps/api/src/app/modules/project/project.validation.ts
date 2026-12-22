import { z } from 'zod';

const create = z.object({
  body: z.object({
    name: z.string().min(2, 'Project name is required'),
    key: z.string().min(2).max(10).optional(),
    description: z.string().optional(),
    color: z.string().optional(),
    workspaceId: z.string().min(1, 'Workspace ID is required'),
    leadId: z.string().optional(),
    deadline: z.string().optional().nullable(),
  }),
});

const update = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    key: z.string().min(2).max(10).optional(),
    description: z.string().optional().nullable(),
    color: z.string().optional(),
    status: z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
    leadId: z.string().optional().nullable(),
    deadline: z.string().optional().nullable(),
  }),
});

export const ProjectValidation = {
  create,
  update,
};
