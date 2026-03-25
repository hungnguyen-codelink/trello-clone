# Task-005: Express App Factory & Global Middleware

**Task ID:** 005
**Title:** Bootstrap Express app with global middleware pipeline, error handler, and database/Redis client singletons
**Estimated LOC:** ~160
**Estimated Time:** 30 min

---

## Description

Create the Express application factory (`app.ts`), the server entry point (`server.ts`), Prisma client singleton, Redis (ioredis) client singleton, and global middleware: CORS, JSON body parser, request logger, and a centralized error-handling middleware that formats errors using the standard error response shape from the API spec.

---

## Spec References

- `technical.md` §1 Architecture Overview
- `technical.md` §2 Technology Stack (Express ^4.18, ioredis ^5.x, Prisma ^5.x)
- `technical.md` §3 Repository structure (`apps/api/src/config/`, `apps/api/src/middleware/`)
- `technical.md` §6.6 Standard Error Response Shape
- `technical.md` §13 Security Considerations (CORS, rate limiting)

---

## Files to Create / Modify

1. `apps/api/src/config/db.ts` — Prisma client singleton export
2. `apps/api/src/config/redis.ts` — ioredis client singleton with connection events logged
3. `apps/api/src/middleware/errorHandler.ts` — Express error middleware, maps known error codes to HTTP status codes, formats `{ code, message, errors[] }` response
4. `apps/api/src/app.ts` — Express app factory: attaches CORS (FRONTEND_URL origin), JSON parser, `/api/v1` router mount, error handler
5. `apps/api/src/server.ts` — entry point: creates app, starts HTTP server on PORT, logs startup

---

## Acceptance Criteria

- [ ] `npm run dev` (in `apps/api`) starts the server and logs the port
- [ ] `GET /api/v1/health` returns `{ "status": "ok" }` (add a health route)
- [ ] Invalid JSON body returns `400 Bad Request` with `{ "code": "BAD_REQUEST" }`
- [ ] Unknown routes return `404 Not Found` with standard error shape
- [ ] CORS allows requests from `FRONTEND_URL` env variable
- [ ] Prisma client is a singleton (no duplicate connections)
- [ ] Redis client connects on startup; connection errors are logged but do not crash the server

---

## BDD Scenarios

_Infrastructure task — no BDD scenarios apply._

---

## Dependencies

- **Task-001** (monorepo setup, package.json)
- **Task-002** (Prisma schema and generated client)
