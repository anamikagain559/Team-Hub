import { z } from 'zod';
import validateRequest from './validateRequest';

describe('validateRequest middleware', () => {
  it('rejects invalid payloads', async () => {
    const schema = z.object({ body: z.object({ email: z.string().email() }) });
    const req: any = { body: { email: 'not-an-email' } };
    const next = jest.fn();

    await validateRequest(schema)(req, {} as any, next);

    expect(next.mock.calls[0][0].name).toBe('ZodError');
  });

  it('strips unknown fields from the request body', async () => {
    const schema = z.object({
      body: z.object({ name: z.string(), role: z.string().optional() }),
    });
    const req: any = {
      body: { name: 'Alice', isAdmin: true, password: 'secret' },
    };
    const next = jest.fn();

    await validateRequest(schema)(req, {} as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Alice' });
  });
});
