import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload, AuthError } from '../modules/auth/auth.service';

/**
 * Augment Express Request type with user property
 */
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Middleware to authenticate JWT Bearer token
 * Verifies token signature, expiry, and checks Redis blacklist
 * Attaches decoded JWT payload to req.user
 *
 * @throws AuthError with code and statusCode for error handler to catch
 */
export async function authenticateToken(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Extract Bearer token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new AuthError(
        'UNAUTHORIZED',
        'Missing or invalid Authorization header',
        401
      );
      return next(error);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token (checks signature, expiry, and Redis blacklist)
    const decoded = await verifyAccessToken(token);

    // Attach user to request
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AuthError) {
      return next(error);
    }

    // Handle unexpected errors
    const unexpectedError = new AuthError(
      'UNAUTHORIZED',
      'Token verification failed',
      401
    );
    next(unexpectedError);
  }
}
