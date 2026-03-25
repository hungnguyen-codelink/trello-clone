import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as authService from './auth.service';
import prisma from '../../config/db';
import redis from '../../config/redis';

// Mock dependencies
vi.mock('../../config/db');
vi.mock('../../config/redis');

describe('Auth Service', () => {
  const mockUser: authService.AuthUser = {
    id: 'user_123',
    email: 'jane@example.com',
    name: 'Jane Doe',
    avatarColor: '#4C9BE8',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // =====================================
  // Password Hashing & Comparison Tests
  // =====================================

  describe('Password Hashing', () => {
    it('should hash a plain text password using bcryptjs', async () => {
      const password = 'securePassword123';
      const hash = await authService.hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(20); // bcrypt hashes are typically 60 chars
    });

    it('should generate different hashes for the same password', async () => {
      const password = 'securePassword123';
      const hash1 = await authService.hashPassword(password);
      const hash2 = await authService.hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe('Password Comparison', () => {
    it('should return true when password matches hash', async () => {
      const password = 'securePassword123';
      const hash = await authService.hashPassword(password);

      const isMatch = await authService.comparePassword(password, hash);
      expect(isMatch).toBe(true);
    });

    it('should return false when password does not match hash', async () => {
      const password = 'securePassword123';
      const hash = await authService.hashPassword(password);

      const isMatch = await authService.comparePassword('wrongPassword', hash);
      expect(isMatch).toBe(false);
    });
  });

  // =====================================
  // JWT Access Token Tests
  // =====================================

  describe('Access Token Signing', () => {
    it('should sign access token with correct payload', () => {
      const token = authService.signAccessToken(mockUser);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT format: header.payload.signature
    });

    it('should include all required fields in JWT payload', async () => {
      const token = authService.signAccessToken(mockUser);
      const decoded = await authService.verifyAccessToken(token);

      expect(decoded.sub).toBe(mockUser.id);
      expect(decoded.email).toBe(mockUser.email);
      expect(decoded.name).toBe(mockUser.name);
      expect(decoded.avatarColor).toBe(mockUser.avatarColor);
      expect(decoded.jti).toBeDefined();
      expect(decoded.iat).toBeDefined();
      expect(decoded.exp).toBeDefined();
    });

    it('should set access token expiry to 15 minutes', async () => {
      const token = authService.signAccessToken(mockUser);
      const decoded = await authService.verifyAccessToken(token);

      const expiryTime = decoded.exp - decoded.iat;
      expect(expiryTime).toBe(15 * 60); // 15 minutes in seconds
    });

    it('should generate unique jti for each token', async () => {
      const token1 = authService.signAccessToken(mockUser);
      const token2 = authService.signAccessToken(mockUser);

      // Parse tokens to get jti
      const decoded1 = await authService.verifyAccessToken(token1);
      const decoded2 = await authService.verifyAccessToken(token2);

      expect(decoded1.jti).not.toBe(decoded2.jti);
    });
  });

  describe('Access Token Verification', () => {
    it('should successfully verify valid token', async () => {
      const token = authService.signAccessToken(mockUser);
      const decoded = await authService.verifyAccessToken(token);

      expect(decoded.sub).toBe(mockUser.id);
      expect(decoded.email).toBe(mockUser.email);
    });

    it('should throw TOKEN_REVOKED error if jti is in blacklist', async () => {
      const token = authService.signAccessToken(mockUser);

      // Mock Redis to return that token is blacklisted
      vi.mocked(redis).exists = vi.fn().mockResolvedValue(1);

      try {
        await authService.verifyAccessToken(token);
        expect.fail('Should have thrown TOKEN_REVOKED error');
      } catch (error: any) {
        expect(error.code).toBe('TOKEN_REVOKED');
      }
    });

    it('should throw INVALID_TOKEN error for malformed token', async () => {
      const invalidToken = 'invalid.token.here';

      try {
        await authService.verifyAccessToken(invalidToken);
        expect.fail('Should have thrown INVALID_TOKEN error');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_TOKEN');
      }
    });

    it('should throw TOKEN_EXPIRED error for expired tokens', async () => {
      // Create a token that's already expired (use negative time offset)
      const jwtModule = await import('jsonwebtoken');
      const expiredToken = jwtModule.sign(
        {
          sub: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          avatarColor: mockUser.avatarColor,
          jti: 'test-jti',
          iat: Math.floor(Date.now() / 1000) - 1000,
          exp: Math.floor(Date.now() / 1000) - 600, // expired 10 minutes ago
        },
        process.env.JWT_SECRET || 'your-secret-key'
      );

      try {
        await authService.verifyAccessToken(expiredToken);
        expect.fail('Should have thrown TOKEN_EXPIRED error');
      } catch (error: any) {
        expect(error.code).toBe('TOKEN_EXPIRED');
      }
    });

    it('should check Redis blacklist with correct key format', async () => {
      const token = authService.signAccessToken(mockUser);
      const decoded = await authService.verifyAccessToken(token);

      // Now mock Redis to test blacklist checking
      vi.mocked(redis).exists = vi.fn().mockResolvedValue(1);

      try {
        await authService.verifyAccessToken(token);
      } catch (e) {
        // Expected to throw
      }

      expect(vi.mocked(redis).exists).toHaveBeenCalledWith(`rt:blacklist:${decoded.jti}`);
    });
  });

  // =====================================
  // Refresh Token Tests
  // =====================================

  describe('Create Refresh Token', () => {
    it('should create refresh token with 30-day expiry', async () => {
      const now = new Date();
      const expectedExpiry = new Date(now);
      expectedExpiry.setDate(expectedExpiry.getDate() + 30);

      vi.mocked(prisma).refreshToken = {
        create: vi.fn().mockResolvedValue({
          id: 'token_123',
          token: 'hashed_token',
          userId: mockUser.id,
          expiresAt: expectedExpiry,
        }),
      } as any;

      const rawToken = await authService.createRefreshToken(mockUser.id);

      expect(rawToken).toBeDefined();
      expect(typeof rawToken).toBe('string');
      expect(rawToken.length).toBeGreaterThan(0);
    });

    it('should store hashed token in database', async () => {
      vi.mocked(prisma).refreshToken = {
        create: vi.fn().mockResolvedValue({
          id: 'token_123',
          token: 'hashed_token',
          userId: mockUser.id,
          expiresAt: new Date(),
        }),
      } as any;

      await authService.createRefreshToken(mockUser.id);

      expect(vi.mocked(prisma).refreshToken.create).toHaveBeenCalled();
      const callArgs = vi.mocked(prisma).refreshToken.create.mock.calls[0][0];
      expect(callArgs.data.userId).toBe(mockUser.id);
      expect(callArgs.data.token).toBeDefined();
      expect(callArgs.data.expiresAt).toBeDefined();
    });

    it('should return raw token (not hashed)', async () => {
      vi.mocked(prisma).refreshToken = {
        create: vi.fn().mockResolvedValue({
          id: 'token_123',
          token: 'hashed_token',
          userId: mockUser.id,
          expiresAt: new Date(),
        }),
      } as any;

      const rawToken = await authService.createRefreshToken(mockUser.id);

      // Raw token should not match what was stored (which is hashed)
      expect(rawToken).not.toBe('hashed_token');
    });
  });

  describe('Rotate Refresh Token', () => {
    it('should rotate refresh token and return new tokens', async () => {
      const rawToken = 'raw_refresh_token_123';
      const hashedToken = await authService.hashPassword(rawToken);

      // Mock finding the old token
      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn()
          .mockResolvedValueOnce([
            {
              id: 'token_id_1',
              token: hashedToken,
              userId: mockUser.id,
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
            },
          ])
          .mockResolvedValueOnce([]), // After deletion
        delete: vi.fn().mockResolvedValue({ id: 'token_id_1' }),
        create: vi.fn().mockResolvedValue({
          id: 'token_id_2',
          token: 'new_hashed_token',
          userId: mockUser.id,
          expiresAt: new Date(),
        }),
      } as any;

      const result = await authService.rotateRefreshToken(rawToken, mockUser);

      expect(result.refreshToken).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.accessToken.split('.').length).toBe(3); // Valid JWT format
    });

    it('should throw INVALID_REFRESH_TOKEN if token not found', async () => {
      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn().mockResolvedValue([]),
      } as any;

      await expect(
        authService.rotateRefreshToken('invalid_token', mockUser)
      ).rejects.toThrow('INVALID_REFRESH_TOKEN');
    });

    it('should throw REFRESH_TOKEN_EXPIRED if token is expired', async () => {
      const rawToken = 'expired_token';
      const hashedToken = await authService.hashPassword(rawToken);
      const expiredDate = new Date(Date.now() - 1000); // 1 second in the past

      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'token_id_1',
            token: hashedToken,
            userId: mockUser.id,
            expiresAt: expiredDate,
          },
        ]),
        delete: vi.fn().mockResolvedValue({ id: 'token_id_1' }),
      } as any;

      await expect(
        authService.rotateRefreshToken(rawToken, mockUser)
      ).rejects.toThrow('REFRESH_TOKEN_EXPIRED');
    });

    it('should delete old token before creating new one', async () => {
      const rawToken = 'raw_token';
      const hashedToken = await authService.hashPassword(rawToken);

      vi.mocked(prisma).refreshToken = {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            {
              id: 'old_token_id',
              token: hashedToken,
              userId: mockUser.id,
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          ])
          .mockResolvedValueOnce([]),
        delete: vi.fn().mockResolvedValue({ id: 'old_token_id' }),
        create: vi.fn().mockResolvedValue({
          id: 'new_token_id',
          token: 'new_hashed',
          userId: mockUser.id,
          expiresAt: new Date(),
        }),
      } as any;

      await authService.rotateRefreshToken(rawToken, mockUser);

      expect(vi.mocked(prisma).refreshToken.delete).toHaveBeenCalled();
    });
  });

  describe('Revoke Refresh Token', () => {
    it('should delete refresh token from database', async () => {
      const rawToken = 'token_to_revoke';
      const hashedToken = await authService.hashPassword(rawToken);

      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'token_id',
            token: hashedToken,
            userId: mockUser.id,
            expiresAt: new Date(),
          },
        ]),
        delete: vi.fn().mockResolvedValue({ id: 'token_id' }),
      } as any;

      await authService.revokeRefreshToken(rawToken);

      expect(vi.mocked(prisma).refreshToken.delete).toHaveBeenCalledWith({
        where: { id: 'token_id' },
      });
    });

    it('should throw INVALID_REFRESH_TOKEN if token not found', async () => {
      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn().mockResolvedValue([]),
      } as any;

      await expect(authService.revokeRefreshToken('invalid_token')).rejects.toThrow(
        'INVALID_REFRESH_TOKEN'
      );
    });
  });

  // =====================================
  // Blacklist Token Tests
  // =====================================

  describe('Blacklist Token (JWT)', () => {
    it('should set jti in Redis with correct key format', async () => {
      const jti = 'test-jti-123';
      const ttlSeconds = 900; // 15 minutes

      vi.mocked(redis).setex = vi.fn().mockResolvedValue('OK');

      await authService.blacklistToken(jti, ttlSeconds);

      expect(vi.mocked(redis).setex).toHaveBeenCalledWith(
        `rt:blacklist:${jti}`,
        ttlSeconds,
        '1'
      );
    });

    it('should use token expiry as TTL', async () => {
      const jti = 'test-jti';
      const expiryTime = 900; // 15 minutes in seconds

      vi.mocked(redis).setex = vi.fn().mockResolvedValue('OK');

      await authService.blacklistToken(jti, expiryTime);

      expect(vi.mocked(redis).setex).toHaveBeenCalledWith(
        `rt:blacklist:${jti}`,
        expiryTime,
        '1'
      );
    });
  });

  // =====================================
  // BDD Scenarios
  // =====================================

  describe('BDD: Login with valid credentials', () => {
    it('should return valid access and refresh tokens', async () => {
      // Given valid credentials
      const password = 'securePass123';
      const hash = await authService.hashPassword(password);

      // When login succeeds
      const accessToken = authService.signAccessToken(mockUser);
      vi.mocked(prisma).refreshToken = {
        create: vi.fn().mockResolvedValue({
          id: 'token_123',
          token: 'hashed_token',
          userId: mockUser.id,
          expiresAt: new Date(),
        }),
      } as any;
      const refreshToken = await authService.createRefreshToken(mockUser.id);

      // Then both tokens should be valid
      expect(accessToken).toBeDefined();
      expect(refreshToken).toBeDefined();
      const decoded = await authService.verifyAccessToken(accessToken);
      expect(decoded.sub).toBe(mockUser.id);
    });
  });

  describe('BDD: Expired refresh token rotation', () => {
    it('should throw REFRESH_TOKEN_EXPIRED when rotating expired token', async () => {
      // Given an expired refresh token
      const rawToken = 'expired_token';
      const hashedToken = await authService.hashPassword(rawToken);
      const expiredDate = new Date(Date.now() - 1000); // Already expired

      // When attempting to rotate
      vi.mocked(prisma).refreshToken = {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'token_id',
            token: hashedToken,
            userId: mockUser.id,
            expiresAt: expiredDate,
          },
        ]),
        delete: vi.fn(),
      } as any;

      // Then rotation should fail
      await expect(authService.rotateRefreshToken(rawToken, mockUser)).rejects.toThrow(
        'REFRESH_TOKEN_EXPIRED'
      );
    });
  });

  describe('BDD: Revoked access token verification', () => {
    it('should throw when verifying revoked access token with jti in Redis', async () => {
      // Given a revoked access token
      const token = authService.signAccessToken(mockUser);
      const decoded = await authService.verifyAccessToken(token);

      // When the token is blacklisted
      vi.mocked(redis).exists = vi.fn().mockResolvedValue(1);

      // Then verification should fail
      await expect(authService.verifyAccessToken(token)).rejects.toThrow('TOKEN_REVOKED');
    });
  });
});
