import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

interface ErrorResponse {
  code: string;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}

interface CustomError extends Error {
  code?: string;
  statusCode?: number;
  errors?: any;
}

const errorCodeToStatus: Record<string, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  RATE_LIMIT_EXCEEDED: 429,
  INTERNAL_SERVER_ERROR: 500,
};

export function errorHandler(
  err: CustomError | Error | SyntaxError,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error('[Error Handler]', err);

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const errorResponse: ErrorResponse = {
      code: 'UNPROCESSABLE_ENTITY',
      message: 'Validation failed',
      errors: err.errors.map((error) => ({
        field: error.path.join('.'),
        message: error.message,
      })),
    };
    return res.status(422).json(errorResponse);
  }

  // Handle JSON parse errors (malformed JSON)
  if (err instanceof SyntaxError && 'body' in err) {
    const errorResponse: ErrorResponse = {
      code: 'BAD_REQUEST',
      message: 'Invalid JSON in request body',
    };
    return res.status(400).json(errorResponse);
  }

  // Handle custom errors with code
  if (err instanceof Error) {
    const code = (err as CustomError).code || 'INTERNAL_SERVER_ERROR';
    const statusCode = (err as CustomError).statusCode || errorCodeToStatus[code] || 500;

    const errorResponse: ErrorResponse = {
      code,
      message: err.message || 'An error occurred',
    };

    return res.status(statusCode).json(errorResponse);
  }

  // Fallback for unknown errors
  const errorResponse: ErrorResponse = {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
  };

  res.status(500).json(errorResponse);
}
