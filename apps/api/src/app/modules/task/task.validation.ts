import { z } from 'zod';

const create = z.object({
  body: z.object({
    title: z.string().min(2),
    description: z.string().optional(),
    assigneeId: z.string().uuid(),
    goalId: z.string().uuid().optional().nullable(),
    projectId: z.string().uuid().optional().nullable(),
    workspaceId: z.string().uuid(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    status: z.string().optional(),
    dueDate: z.string().optional().nullable(),
  }),
});

const update = z.object({
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().optional().nullable(),
    assigneeId: z.string().uuid().optional(),
    goalId: z.string().uuid().optional().nullable(),
    projectId: z.string().uuid().optional().nullable(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    status: z.string().optional(),
    dueDate: z.string().optional().nullable(),
    position: z.number().int().optional(),
  }),
});

const updateStatus = z.object({
  body: z.object({
    status: z.string(),
  }),
});

const createComment = z.object({
  body: z.object({
    content: z.string().min(1, 'Comment cannot be empty'),
  }),
});

export const TaskValidation = {
  create,
  update,
  updateStatus,
  createComment,
};
