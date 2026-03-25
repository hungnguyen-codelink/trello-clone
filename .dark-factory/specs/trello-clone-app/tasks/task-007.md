# Task-007: Auth Routes & Controllers

**Task ID:** 007
**Title:** Implement auth API routes: register, login, logout, refresh, and /me endpoints
**Estimated LOC:** ~180
**Estimated Time:** 30 min

---

## Description

Implement the five auth REST endpoints with Zod request validation, calling the auth service, and returning the correct HTTP status codes and response shapes. Set and clear the `refreshToken` HttpOnly cookie. Mount routes at `/api/v1/auth`.

---

## Spec References

- `technical.md` §6.1 Auth Endpoints (all 5 endpoints with request/response shapes)
- `functional.md` §2.1 Registration (inline error messages)
- `functional.md` §2.2 Login
- `functional.md` §2.3 Logout
- `functional.md` §2.4 Session Persistence (refresh flow)

---

## Files to Create / Modify

1. `apps/api/src/modules/auth/auth.controller.ts` — `register`, `login`, `logout`, `refresh`, `getMe` controller functions
2. `apps/api/src/modules/auth/auth.routes.ts` — Express Router mounting all 5 routes with Zod validation middleware
3. `apps/api/src/app.ts` (modify) — mount `/api/v1/auth` router

---

## Acceptance Criteria

- [ ] `POST /api/v1/auth/register` with valid body → `201` + `{ accessToken, user }` + sets `refreshToken` HttpOnly cookie
- [ ] `POST /api/v1/auth/register` with duplicate email → `409` + `{ code: "EMAIL_TAKEN", message: "An account with this email already exists." }`
- [ ] `POST /api/v1/auth/register` with password < 8 chars → `422` validation error
- [ ] `POST /api/v1/auth/login` with correct credentials → `200` + `{ accessToken, user }` + sets cookie
- [ ] `POST /api/v1/auth/login` with wrong credentials → `401` + `{ code: "INVALID_CREDENTIALS", message: "Invalid email or password." }`
- [ ] `POST /api/v1/auth/logout` (authenticated) → `204`, deletes refresh token from DB, blacklists access token jti in Redis, clears cookie
- [ ] `POST /api/v1/auth/refresh` with valid cookie → `200` + new `{ accessToken }` + rotated cookie
- [ ] `POST /api/v1/auth/refresh` with invalid/expired cookie → `401`
- [ ] `GET /api/v1/auth/me` (authenticated) → `200` + `{ id, name, email, avatarColor }`

---

## BDD Scenarios

- **Scenario [func §2.1]:** Given valid registration data → account created, auto-logged in, redirected to dashboard
- **Scenario [func §2.1]:** Given duplicate email → inline error "An account with this email already exists."
- **Scenario [func §2.1]:** Given password < 8 chars → inline error "Password must be at least 8 characters."
- **Scenario [func §2.2]:** Given correct credentials → authenticated and redirected
- **Scenario [func §2.2]:** Given wrong credentials → "Invalid email or password."
- **Scenario [func §2.3]:** Given logout → session invalidated, redirected to login

---

## Dependencies

- **Task-003** (shared Zod schemas for validation)
- **Task-005** (Express app factory, error handler middleware)
- **Task-006** (auth service functions)
