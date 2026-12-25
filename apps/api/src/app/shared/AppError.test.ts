import httpStatus from 'http-status';
import { AppError } from './AppError';

describe('AppError', () => {
  it('stores status code, message, error code and operational flag', () => {
    const error = new AppError(httpStatus.UNPROCESSABLE_ENTITY, 'Invalid state', 'INVALID_STATE');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe('AppError');
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe('Invalid state');
    expect(error.errorCode).toBe('INVALID_STATE');
    expect(error.isOperational).toBe(true);
  });

  it('creates errors through static helpers', () => {
    expect(AppError.badRequest('bad').statusCode).toBe(httpStatus.BAD_REQUEST);
    expect(AppError.unauthorized().statusCode).toBe(httpStatus.UNAUTHORIZED);
    expect(AppError.unauthorized().message).toBe('Unauthorized');
    expect(AppError.forbidden('nope').statusCode).toBe(httpStatus.FORBIDDEN);
    expect(AppError.notFound('missing').statusCode).toBe(httpStatus.NOT_FOUND);
    expect(AppError.conflict('duplicate').statusCode).toBe(httpStatus.CONFLICT);
    expect(AppError.gone('expired').statusCode).toBe(httpStatus.GONE);
    expect(AppError.badGateway('upstream').statusCode).toBe(httpStatus.BAD_GATEWAY);
  });

  it('preserves prototype so instanceof checks work after extending Error', () => {
    const error = AppError.notFound('missing');
    expect(error instanceof AppError).toBe(true);
  });
});
