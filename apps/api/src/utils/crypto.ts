import crypto from 'crypto';

/**
 * Generate a cryptographically secure random token
 * Used for opaque refresh tokens stored in the database
 * @param bytes - Number of bytes to generate (default: 32 for 256-bit token)
 * @returns Base64-encoded token
 */
export function generateSecureToken(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString('base64');
}

/**
 * Generate a unique JWT ID (jti) claim
 * Used to identify individual JWT tokens for revocation/blacklisting
 * @returns UUID-like string suitable for jti claim
 */
export function generateJti(): string {
  return crypto.randomUUID();
}
