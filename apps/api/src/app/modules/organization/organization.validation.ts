import { z } from 'zod';

const create = z.object({
  body: z.object({
    name: z.string().min(2, 'Organization name must be at least 2 characters'),
    slug: z.string().optional(),
    description: z.string().optional(),
    logo: z.string().optional(),
    plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
  }),
});

const update = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    logo: z.string().optional(),
    plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
  }),
});

const inviteMember = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
    role: z.enum(['OWNER', 'ADMIN', 'MEMBER']).optional(),
  }),
});

const updateMemberRole = z.object({
  body: z.object({
    role: z.enum(['OWNER', 'ADMIN', 'MEMBER']),
  }),
});

export const OrganizationValidation = {
  create,
  update,
  inviteMember,
  updateMemberRole,
};
