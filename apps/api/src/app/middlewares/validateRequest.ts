import { NextFunction, Request, Response } from 'express';

const validateRequest = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
        cookies: req.cookies,
      });

      // Persist the sanitized/coerced values so unknown fields cannot be
      // passed through to services (prevents mass-assignment issues).
      if (parsed && typeof parsed === 'object' && parsed.body !== undefined) {
        req.body = parsed.body;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default validateRequest;
