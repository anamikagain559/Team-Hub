import { z } from 'zod';

const generateTask = z.object({
  body: z.object({
    title: z.string().min(2, 'Please enter a task title first'),
    projectName: z.string().optional(),
    dueDate: z.string().optional().nullable(),
  }),
});

export const AiValidation = {
  generateTask,
};
