import httpStatus from 'http-status';

/**
 * Operational error with an explicit HTTP status code.
 * Throw this from services/middleware so the global error handler can
 * respond with the correct status instead of falling back to 500.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean = true;
  public readonly errorCode?: string;

  constructor(statusCode: number, message: string, errorCode?: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message: string, errorCode?: string): AppError {
    return new AppError(httpStatus.BAD_REQUEST, message, errorCode);
  }

  static unauthorized(message = 'Unauthorized', errorCode?: string): AppError {
    return new AppError(httpStatus.UNAUTHORIZED, message, errorCode);
  }

  static forbidden(message = 'Forbidden', errorCode?: string): AppError {
    return new AppError(httpStatus.FORBIDDEN, message, errorCode);
  }

  static notFound(message = 'Resource not found', errorCode?: string): AppError {
    return new AppError(httpStatus.NOT_FOUND, message, errorCode);
  }

  static conflict(message: string, errorCode?: string): AppError {
    return new AppError(httpStatus.CONFLICT, message, errorCode);
  }

  static gone(message: string, errorCode?: string): AppError {
    return new AppError(httpStatus.GONE, message, errorCode);
  }

  static badGateway(message: string, errorCode?: string): AppError {
    return new AppError(httpStatus.BAD_GATEWAY, message, errorCode);
  }
}

export default AppError;
