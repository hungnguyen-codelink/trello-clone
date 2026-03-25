# Task-006: Auth Service (JWT, bcrypt, Refresh Tokens)

**Task ID:** 006
**Title:** Implement authentication service: password hashing, JWT signing/verification, refresh token management
**Estimated LOC:** ~170
**Estimated Time:** 30 min

---

## Description

Implement the core authentication business logic: bcrypt password hashing/comparison, JWT access token signing (15 min expiry) and verification, refresh token creation/rotation/revocation stored in PostgreSQL, and Redis-based JWT blacklisting for logout. This is a pure service layer with no route handlers.

---

## Spec References

- `technical.md` §5.1 Token Flow
- `technical.md` §5.2 JWT Payload (`sub`, `email`, `name`, `avatarColor`, `iat`, `exp`, `jti`)
- `technical.md` §5.3 Auth Middleware (Redis blacklist check for `jti`)
- `technical.md` §4.2 Redis Key Structure (`rt:blacklist:{jti}`)

---

## Files to Create / Modify

1. `apps/api/src/modules/auth/auth.service.ts` — functions: `hashPassword`, `comparePassword`, `signAccessToken`, `verifyAccessToken`, `createRefreshToken`, `rotateRefreshToken`, `revokeRefreshToken`, `blacklistToken`
2. `apps/api/src/utils/crypto.ts` — helper: `generateSecureToken` (crypto.randomBytes for opaque refresh tokens), `generateJti`

---

## Acceptance Criteria

- [ ] `hashPassword(plain)` returns a bcrypt hash (cost factor 12)
- [ ] `comparePassword(plain, hash)` returns `true` for matching credentials
- [ ] `signAccessToken(user)` returns a JWT with payload `{ sub, email, name, avatarColor, jti }` expiring in 15 minutes
- [ ] `verifyAccessToken(token)` throws on expired/invalid tokens; returns decoded payload on success
- [ ] `verifyAccessToken(token)` checks Redis blacklist for `jti` and throws `TOKEN_REVOKED` if found
- [ ] `createRefreshToken(userId)` stores a hashed token in `refresh_tokens` table with 30-day expiry, returns the raw token
- [ ] `rotateRefreshToken(rawToken)` verifies the stored token, deletes the old record, creates a new one, returns new raw token + new access token
- [ ] `revokeRefreshToken(rawToken)` deletes the DB record; `blacklistToken(jti, ttlSeconds)` sets `SETEX rt:blacklist:{jti}` in Redis
- [ ] Unit tests pass for all exported functions (mocking Prisma and Redis)

---

## BDD Scenarios

- **Scenario:** Given valid credentials, login returns valid access + refresh tokens
- **Scenario:** Given expired refresh token, rotation throws `REFRESH_TOKEN_EXPIRED`
- **Scenario:** Given a revoked access token (jti in Redis), verification throws

---

## Dependencies

- **Task-002** (Prisma schema with RefreshToken model)
- **Task-005** (Redis client singleton)
