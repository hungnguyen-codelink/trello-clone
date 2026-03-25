import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { authenticateToken } from './authenticate';
import * as authService from '../modules/auth/auth.service';

// Mock the auth service
vi.mock('../modules/auth/auth.service');

describe('Middleware: authenticateToken', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      headers: {},
    } as any;
    res = {} as any;
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('Missing Authorization header', () => {
    it('should return 401 with UNAUTHORIZED code when Authorization header is missing', async () => {
      req.headers = {};

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('UNAUTHORIZED');
      expect((error as authService.AuthError).statusCode).toBe(401);
    });

    it('should return 401 when Authorization header does not start with Bearer', async () => {
      req.headers = { authorization: 'Basic token123' };

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('UNAUTHORIZED');
      expect((error as authService.AuthError).statusCode).toBe(401);
    });

    it('should return 401 when Authorization header is empty', async () => {
      req.headers = { authorization: '' };

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('UNAUTHORIZED');
    });
  });

  describe('Expired token', () => {
    it('should return 401 with TOKEN_EXPIRED when token is expired', async () => {
      const token = 'expired.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      const expiredError = new authService.AuthError(
        'TOKEN_EXPIRED',
        'Token has expired',
        401
      );
      vi.mocked(authService.verifyAccessToken).mockRejectedValue(expiredError);

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('TOKEN_EXPIRED');
      expect((error as authService.AuthError).statusCode).toBe(401);
    });
  });

  describe('Token revoked (in Redis blacklist)', () => {
    it('should return 401 with TOKEN_REVOKED when jti is in Redis blacklist', async () => {
      const token = 'revoked.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      const revokedError = new authService.AuthError(
        'TOKEN_REVOKED',
        'Token has been revoked',
        401
      );
      vi.mocked(authService.verifyAccessToken).mockRejectedValue(revokedError);

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('TOKEN_REVOKED');
      expect((error as authService.AuthError).statusCode).toBe(401);
    });
  });

  describe('Valid token', () => {
    it('should attach decoded user to req.user when token is valid', async () => {
      const mockPayload: authService.JwtPayload = {
        sub: 'user_123',
        email: 'jane@example.com',
        name: 'Jane Doe',
        avatarColor: '#4C9BE8',
        jti: 'jti_123',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      const token = 'valid.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      vi.mocked(authService.verifyAccessToken).mockResolvedValue(mockPayload);

      await authenticateToken(req as Request, res as Response, next);

      expect(authService.verifyAccessToken).toHaveBeenCalledWith(token);
      expect(req.user).toEqual(mockPayload);
      expect(next).toHaveBeenCalledWith(); // Called without error
    });

    it('should set req.user with all required fields', async () => {
      const mockPayload: authService.JwtPayload = {
        sub: 'user_456',
        email: 'john@example.com',
        name: 'John Smith',
        avatarColor: '#E84C4C',
        jti: 'jti_456',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      const token = 'valid.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      vi.mocked(authService.verifyAccessToken).mockResolvedValue(mockPayload);

      await authenticateToken(req as Request, res as Response, next);

      expect(req.user).toBeDefined();
      expect(req.user?.sub).toBe('user_456');
      expect(req.user?.email).toBe('john@example.com');
      expect(req.user?.name).toBe('John Smith');
      expect(req.user?.avatarColor).toBe('#E84C4C');
      expect(req.user?.jti).toBe('jti_456');
    });

    it('should call next() without error for valid token', async () => {
      const mockPayload: authService.JwtPayload = {
        sub: 'user_789',
        email: 'test@example.com',
        name: 'Test User',
        avatarColor: '#4C9BE8',
        jti: 'jti_789',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      const token = 'valid.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      vi.mocked(authService.verifyAccessToken).mockResolvedValue(mockPayload);

      await authenticateToken(req as Request, res as Response, next);

      // Should call next with no arguments (no error)
      expect(next).toHaveBeenCalledWith();
      expect(next).not.toHaveBeenCalledWith(expect.any(Error));
    });

    it('should extract token correctly from Bearer header', async () => {
      const mockPayload: authService.JwtPayload = {
        sub: 'user_123',
        email: 'jane@example.com',
        name: 'Jane Doe',
        avatarColor: '#4C9BE8',
        jti: 'jti_123',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      const token = 'my.jwt.token';
      req.headers = { authorization: `Bearer ${token}` };

      vi.mocked(authService.verifyAccessToken).mockResolvedValue(mockPayload);

      await authenticateToken(req as Request, res as Response, next);

      // Verify that the token was extracted correctly (without 'Bearer ' prefix)
      expect(authService.verifyAccessToken).toHaveBeenCalledWith('my.jwt.token');
    });
  });

  describe('Error handling', () => {
    it('should use next(error) pattern for errors', async () => {
      const token = 'invalid.token';
      req.headers = { authorization: `Bearer ${token}` };

      const authError = new authService.AuthError(
        'INVALID_TOKEN',
        'Invalid token',
        401
      );
      vi.mocked(authService.verifyAccessToken).mockRejectedValue(authError);

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error instanceof Error).toBe(true);
    });

    it('should propagate AuthError to global error handler', async () => {
      const token = 'error.token';
      req.headers = { authorization: `Bearer ${token}` };

      const authError = new authService.AuthError(
        'INVALID_TOKEN',
        'Invalid token',
        401
      );
      vi.mocked(authService.verifyAccessToken).mockRejectedValue(authError);

      await authenticateToken(req as Request, res as Response, next);

      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('INVALID_TOKEN');
    });

    it('should handle unexpected errors gracefully', async () => {
      const token = 'unexpected.error.token';
      req.headers = { authorization: `Bearer ${token}` };

      vi.mocked(authService.verifyAccessToken).mockRejectedValue(
        new Error('Unexpected error')
      );

      await authenticateToken(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error instanceof authService.AuthError).toBe(true);
      expect((error as authService.AuthError).code).toBe('UNAUTHORIZED');
      expect((error as authService.AuthError).statusCode).toBe(401);
    });
  });

  // BDD scenarios
  describe('BDD: Guest accesses protected route (func §1.2)', () => {
    it('should return 401 when guest (no token) tries to access protected route', async () => {
      // Given: Guest with no authorization header
      req.headers = {};

      // When: The middleware processes the request
      await authenticateToken(req as Request, res as Response, next);

      // Then: 401 response with UNAUTHORIZED code
      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('UNAUTHORIZED');
      expect(error.statusCode).toBe(401);
    });
  });
});
