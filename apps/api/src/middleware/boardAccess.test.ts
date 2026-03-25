import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { requireBoardAccess } from './boardAccess';
import * as authService from '../modules/auth/auth.service';
import prisma from '../config/db';
import { BoardRole } from '@prisma/client';

// Mock dependencies
vi.mock('../config/db');

describe('Middleware: requireBoardAccess', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  const mockUser: authService.JwtPayload = {
    sub: 'user_123',
    email: 'jane@example.com',
    name: 'Jane Doe',
    avatarColor: '#4C9BE8',
    jti: 'jti_123',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 900,
  };

  const mockBoardId = 'board_456';

  const mockBoardMember = {
    id: 'member_123',
    boardId: mockBoardId,
    userId: 'user_123',
    role: 'MEMBER' as BoardRole,
    joinedAt: new Date(),
  };

  const mockAdminBoardMember = {
    id: 'member_124',
    boardId: mockBoardId,
    userId: 'user_124',
    role: 'ADMIN' as BoardRole,
    joinedAt: new Date(),
  };

  beforeEach(() => {
    req = {
      headers: {},
      params: { boardId: mockBoardId },
      user: mockUser,
    } as any;
    res = {} as any;
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('User not a board member', () => {
    it('should return 403 FORBIDDEN when user is not a board member', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(null),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('FORBIDDEN');
      expect(error.statusCode).toBe(403);
    });

    it('should query BoardMember with correct boardId and userId', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(null),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(vi.mocked(prisma).boardMember.findUnique).toHaveBeenCalledWith({
        where: {
          boardId_userId: {
            boardId: mockBoardId,
            userId: mockUser.sub,
          },
        },
      });
    });
  });

  describe('Member role check (no role requirement)', () => {
    it('should allow MEMBER role when no role is specified', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toEqual(mockBoardMember);
      expect(next).toHaveBeenCalledWith(); // Called without error
    });

    it('should allow ADMIN role when no role is specified', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockAdminBoardMember),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toEqual(mockAdminBoardMember);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('Admin role requirement', () => {
    it('should deny MEMBER when ADMIN role is required', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess('ADMIN');
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('FORBIDDEN');
      expect(error.statusCode).toBe(403);
    });

    it('should allow ADMIN when ADMIN role is required', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockAdminBoardMember),
      } as any;

      const middleware = requireBoardAccess('ADMIN');
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toEqual(mockAdminBoardMember);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('Member role explicitly specified', () => {
    it('should allow MEMBER when MEMBER role is required', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess('MEMBER');
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toEqual(mockBoardMember);
      expect(next).toHaveBeenCalledWith();
    });

    it('should allow ADMIN when MEMBER role is required', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockAdminBoardMember),
      } as any;

      const middleware = requireBoardAccess('MEMBER');
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toEqual(mockAdminBoardMember);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('Valid membership', () => {
    it('should attach boardMember to req.boardMember for valid member', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(req.boardMember).toBeDefined();
      expect(req.boardMember).toEqual(mockBoardMember);
      expect(req.boardMember?.id).toBe('member_123');
      expect(req.boardMember?.boardId).toBe(mockBoardId);
      expect(req.boardMember?.userId).toBe('user_123');
      expect(req.boardMember?.role).toBe('MEMBER');
    });

    it('should call next() without error for valid membership', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      // Should call next with no arguments (no error)
      expect(next).toHaveBeenCalledWith();
      expect(next).not.toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('Authentication check', () => {
    it('should return 401 when user is not authenticated', async () => {
      req.user = undefined;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('UNAUTHORIZED');
      expect(error.statusCode).toBe(401);
    });
  });

  describe('Parameter validation', () => {
    it('should return BAD_REQUEST when boardId is missing from params', async () => {
      req.params = {}; // No boardId

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('BAD_REQUEST');
      expect(error.statusCode).toBe(400);
    });
  });

  describe('Error handling', () => {
    it('should use next(error) pattern for errors', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(null),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should propagate AuthError to global error handler', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(null),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      const error = (next as any).mock.calls[0][0];
      expect(error instanceof authService.AuthError).toBe(true);
    });

    it('should handle database errors gracefully', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockRejectedValue(new Error('Database error')),
      } as any;

      const middleware = requireBoardAccess();
      await middleware(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(error.statusCode).toBe(500);
    });
  });

  describe('Factory pattern', () => {
    it('should create middleware with no role requirement by default', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess();

      expect(typeof middleware).toBe('function');
      expect(middleware.length).toBe(3); // Express middleware signature: (req, res, next)

      await middleware(req as Request, res as Response, next);
      expect(next).toHaveBeenCalledWith();
    });

    it('should create middleware with ADMIN role requirement', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const middleware = requireBoardAccess('ADMIN');

      expect(typeof middleware).toBe('function');

      await middleware(req as Request, res as Response, next);
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should create independent middleware instances with different roles', async () => {
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      const memberMiddleware = requireBoardAccess('MEMBER');
      const adminMiddleware = requireBoardAccess('ADMIN');

      // Both should be functions
      expect(typeof memberMiddleware).toBe('function');
      expect(typeof adminMiddleware).toBe('function');

      // They should be different instances
      expect(memberMiddleware).not.toBe(adminMiddleware);
    });
  });

  // BDD scenarios
  describe('BDD: Member tries admin-only action (func §1.1)', () => {
    it('should return 403 FORBIDDEN when MEMBER tries to perform ADMIN action', async () => {
      // Given: User is a MEMBER of the board
      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockBoardMember),
      } as any;

      // When: The ADMIN middleware checks the user
      const adminMiddleware = requireBoardAccess('ADMIN');
      await adminMiddleware(req as Request, res as Response, next);

      // Then: 403 response with FORBIDDEN code
      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error.code).toBe('FORBIDDEN');
      expect(error.statusCode).toBe(403);
    });
  });

  describe('BDD: Admin performs admin action (func §1.1)', () => {
    it('should allow ADMIN to perform ADMIN action', async () => {
      // Given: User is an ADMIN of the board
      const adminUser: authService.JwtPayload = {
        ...mockUser,
        sub: 'admin_user_124',
      };
      req.user = adminUser;

      vi.mocked(prisma).boardMember = {
        findUnique: vi.fn().mockResolvedValue(mockAdminBoardMember),
      } as any;

      // When: The ADMIN middleware checks the user
      const adminMiddleware = requireBoardAccess('ADMIN');
      await adminMiddleware(req as Request, res as Response, next);

      // Then: User is allowed to proceed
      expect(next).toHaveBeenCalledWith();
      expect(req.boardMember).toEqual(mockAdminBoardMember);
    });
  });
});
