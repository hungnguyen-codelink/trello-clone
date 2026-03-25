# Task-008: Auth Middleware (JWT Verification & Board Access Control)

**Task ID:** 008
**Title:** Implement authenticateToken and requireBoardAccess Express middlewares
**Estimated LOC:** ~100
**Estimated Time:** 25 min

---

## Description

Create two reusable Express middlewares: `authenticateToken` (verifies Bearer JWT, checks Redis blacklist, attaches `req.user`) and `requireBoardAccess` (verifies the user is a board member, optionally checks for ADMIN role, attaches `req.boardMember`). These middlewares will be used by all protected board/list/card routes.

---

## Spec References

- `technical.md` §5.3 Auth Middleware (step-by-step algorithm)
- `technical.md` §5.4 Board Authorization Middleware (step-by-step algorithm)
- `functional.md` §1.1 Role Matrix
- `functional.md` §1.2 Role Assignment Rules (guest → redirect to /login)

---

## Files to Create / Modify

1. `apps/api/src/middleware/authenticate.ts` — `authenticateToken` middleware: extracts Bearer token, calls `verifyAccessToken`, returns `401` on failure
2. `apps/api/src/middleware/boardAccess.ts` — `requireBoardAccess(role?)` middleware factory: queries `BoardMember`, returns `403` if not found or insufficient role

---

## Acceptance Criteria

- [ ] `authenticateToken`: missing `Authorization` header → `401 { code: "UNAUTHORIZED" }`
- [ ] `authenticateToken`: expired token → `401 { code: "TOKEN_EXPIRED" }`
- [ ] `authenticateToken`: token jti in Redis blacklist → `401 { code: "TOKEN_REVOKED" }`
- [ ] `authenticateToken`: valid token → `req.user` set with `{ sub, email, name, avatarColor }`, calls `next()`
- [ ] `requireBoardAccess()` (member): user not a board member → `403 { code: "FORBIDDEN" }`
- [ ] `requireBoardAccess('ADMIN')`: user is MEMBER (not ADMIN) → `403 { code: "FORBIDDEN" }`
- [ ] `requireBoardAccess()`: valid membership → `req.boardMember` set, calls `next()`
- [ ] Both middlewares use `next(error)` pattern (errors propagate to global error handler)

---

## BDD Scenarios

- **Scenario [func §1.2]:** Guest accesses protected route → 401 response
- **Scenario [func §1.1]:** Member tries admin-only action → 403 response

---

## Dependencies

- **Task-006** (verifyAccessToken, Redis blacklist)
- **Task-005** (Prisma client, error handler)
