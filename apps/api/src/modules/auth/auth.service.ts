import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/db';
import redis from '../../config/redis';
import { generateSecureToken, generateJti } from '../../utils/crypto';

// Configuration
const BCRYPT_COST_FACTOR = 12;
const ACCESS_TOKEN_EXPIRY_MINUTES = 15;
const ACCESS_TOKEN_EXPIRY_SECONDS = ACCESS_TOKEN_EXPIRY_MINUTES * 60;
const REFRESH_TOKEN_EXPIRY_DAYS = 30;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

/**
 * User object with JWT payload fields
 */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
}

/**
 * JWT payload structure
 */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  name: string;
  avatarColor: string;
  jti: string; // JWT ID for revocation
  iat: number; // issued at
  exp: number; // expiration
}

/**
 * Custom error class for auth operations
 */
export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 401
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Hash a plain text password using bcryptjs
 * @param password - Plain text password
 * @returns Promise<string> - Bcrypt hash
 */
export async function hashPassword(password: string): Promise<string> {
  return bcryptjs.hash(password, BCRYPT_COST_FACTOR);
}

/**
 * Compare plain text password with bcryptjs hash
 * @param password - Plain text password
 * @param hash - Bcrypt hash
 * @returns Promise<boolean> - True if passwords match
 */
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

/**
 * Sign an access token (JWT) for a user
 * Includes user data and expiry of 15 minutes
 * @param user - User object with id, email, name, avatarColor
 * @returns string - Signed JWT token
 */
export function signAccessToken(user: AuthUser): string {
  const jti = generateJti();
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = now + ACCESS_TOKEN_EXPIRY_SECONDS;

  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    avatarColor: user.avatarColor,
    jti,
    iat: now,
    exp: expiresIn,
  };

  return jwt.sign(payload, JWT_SECRET);
}

/**
 * Verify and decode an access token
 * Checks JWT signature, expiry, and Redis blacklist for revoked tokens
 * @param token - JWT token to verify
 * @returns JwtPayload - Decoded token payload
 * @throws AuthError if token is invalid, expired, or revoked
 */
export async function verifyAccessToken(token: string): Promise<JwtPayload> {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;

    // Check if token is blacklisted (revoked)
    const isBlacklisted = await redis.exists(`rt:blacklist:${decoded.jti}`);
    if (isBlacklisted) {
      throw new AuthError('TOKEN_REVOKED', 'Token has been revoked', 401);
    }

    return decoded;
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }

    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthError('TOKEN_EXPIRED', 'Token has expired', 401);
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthError('INVALID_TOKEN', 'Invalid token', 401);
    }

    throw new AuthError('TOKEN_VERIFICATION_FAILED', 'Token verification failed', 401);
  }
}

/**
 * Create a new refresh token for a user
 * Stores a hashed token in the database with 30-day expiry
 * @param userId - User ID
 * @returns Promise<string> - Raw (unhashed) refresh token to send to client
 */
export async function createRefreshToken(userId: string): Promise<string> {
  const rawToken = generateSecureToken();
  const hashedToken = await hashPassword(rawToken);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      token: hashedToken,
      userId,
      expiresAt,
    },
  });

  return rawToken;
}

/**
 * Rotate a refresh token
 * Verifies the current token is valid and not expired, deletes it, and creates a new one
 * Also returns a new access token
 * @param rawToken - Raw refresh token from client
 * @param user - User object for access token generation
 * @returns Promise<{ refreshToken: string; accessToken: string }>
 * @throws AuthError if token is invalid or expired
 */
export async function rotateRefreshToken(
  rawToken: string,
  user: AuthUser
): Promise<{ refreshToken: string; accessToken: string }> {
  // Find the refresh token in database
  // We need to compare hashes since the stored token is hashed
  const tokens = await prisma.refreshToken.findMany({
    where: { userId: user.id },
  });

  let validToken = null;
  for (const token of tokens) {
    const isValid = await comparePassword(rawToken, token.token);
    if (isValid) {
      validToken = token;
      break;
    }
  }

  if (!validToken) {
    throw new AuthError('INVALID_REFRESH_TOKEN', 'Refresh token not found', 401);
  }

  // Check if token is expired
  if (new Date() > validToken.expiresAt) {
    await prisma.refreshToken.delete({ where: { id: validToken.id } });
    throw new AuthError('REFRESH_TOKEN_EXPIRED', 'Refresh token has expired', 401);
  }

  // Delete old token and create new one
  await prisma.refreshToken.delete({ where: { id: validToken.id } });
  const newRefreshToken = await createRefreshToken(user.id);

  // Generate new access token
  const newAccessToken = signAccessToken(user);

  return {
    refreshToken: newRefreshToken,
    accessToken: newAccessToken,
  };
}

/**
 * Revoke a refresh token
 * Deletes the token record from the database
 * @param rawToken - Raw refresh token to revoke
 * @throws AuthError if token not found
 */
export async function revokeRefreshToken(rawToken: string): Promise<void> {
  // Find and delete the refresh token
  // We need to compare hashes since stored tokens are hashed
  const tokens = await prisma.refreshToken.findMany();

  let foundToken = false;
  for (const token of tokens) {
    const isValid = await comparePassword(rawToken, token.token);
    if (isValid) {
      await prisma.refreshToken.delete({ where: { id: token.id } });
      foundToken = true;
      break;
    }
  }

  if (!foundToken) {
    throw new AuthError('INVALID_REFRESH_TOKEN', 'Refresh token not found', 401);
  }
}

/**
 * Blacklist an access token (JWT)
 * Sets the JTI in Redis with a TTL matching the token's remaining lifetime
 * @param jti - JWT ID to blacklist
 * @param ttlSeconds - Time-to-live in seconds
 */
export async function blacklistToken(jti: string, ttlSeconds: number): Promise<void> {
  const key = `rt:blacklist:${jti}`;
  await redis.setex(key, ttlSeconds, '1');
}
