import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthError } from '../modules/auth/auth.service';
import { BoardMember as PrismaBoardMember } from '@prisma/client';

/**
 * Augment Express Request type with boardMember property
 */
declare global {
  namespace Express {
    interface Request {
      boardMember?: PrismaBoardMember;
    }
  }
}

/**
 * Middleware factory to verify board membership and optional role check
 * Extracts boardId from req.params, queries BoardMember, and attaches to req.boardMember
 *
 * @param role - Optional role requirement: 'ADMIN' | 'MEMBER' | undefined
 *   - If 'ADMIN': only ADMIN members can proceed
 *   - If 'MEMBER' or undefined: any member can proceed (MEMBER or ADMIN)
 * @returns Middleware function
 */
export function requireBoardAccess(role?: 'ADMIN' | 'MEMBER') {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      // Verify user is authenticated (authenticateToken middleware must run first)
      if (!req.user) {
        const error = new AuthError(
          'UNAUTHORIZED',
          'User not authenticated',
          401
        );
        return next(error);
      }

      // Extract boardId from URL params
      const { boardId } = req.params;

      if (!boardId) {
        const error = new AuthError(
          'BAD_REQUEST',
          'Missing boardId parameter',
          400
        );
        (error as any).code = 'BAD_REQUEST';
        (error as any).statusCode = 400;
        return next(error);
      }

      // Query BoardMember table for this user on this board
      const boardMember = await prisma.boardMember.findUnique({
        where: {
          boardId_userId: {
            boardId,
            userId: req.user.sub,
          },
        },
      });

      // If user is not a member of this board
      if (!boardMember) {
        const error = new AuthError(
          'FORBIDDEN',
          'You are not a member of this board',
          403
        );
        return next(error);
      }

      // If role requirement is specified, check if user has sufficient role
      if (role === 'ADMIN' && boardMember.role !== 'ADMIN') {
        const error = new AuthError(
          'FORBIDDEN',
          'You must be a board admin to perform this action',
          403
        );
        return next(error);
      }

      // Attach boardMember to request
      req.boardMember = boardMember;
      next();
    } catch (error) {
      if (error instanceof AuthError) {
        return next(error);
      }

      // Handle database or unexpected errors
      const unexpectedError = new AuthError(
        'INTERNAL_SERVER_ERROR',
        'Failed to verify board access',
        500
      );
      next(unexpectedError);
    }
  };
}
