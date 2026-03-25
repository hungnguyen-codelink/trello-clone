# Task-001: Monorepo Workspace Setup

**Task ID:** 001
**Title:** Initialize monorepo with npm workspaces, TypeScript configs, Docker Compose, and environment templates
**Estimated LOC:** ~150
**Estimated Time:** 30 min

---

## Description

Bootstrap the entire project repository structure as a monorepo using npm workspaces. Create the root `package.json` with workspace definitions, shared TypeScript base configuration, Docker Compose for local development (PostgreSQL + Redis), and `.env.example` files for both `apps/api` and `apps/web`.

---

## Spec References

- `technical.md` §2 Technology Stack
- `technical.md` §3 Repository & Project Structure
- `technical.md` §15 Infrastructure & Deployment
- `technical.md` §16 Environment Variables

---

## Files to Create / Modify

1. `package.json` (root) — workspace config, root dev scripts
2. `docker-compose.yml` — PostgreSQL 15 + Redis services
3. `tsconfig.base.json` (root) — shared TypeScript compiler options (strict, ES2022, moduleResolution node)
4. `apps/api/package.json` — backend dependencies (express, prisma, socket.io, ioredis, jsonwebtoken, bcryptjs, zod, vitest, supertest, tsx)
5. `apps/web/package.json` — frontend dependencies (react, vite, react-router-dom, @tanstack/react-query, zustand, socket.io-client, @dnd-kit/core, @dnd-kit/sortable, tailwindcss, react-hook-form, zod, @uiw/react-md-editor, vitest, @testing-library/react, playwright)
6. `apps/api/.env.example` — DATABASE_URL, REDIS_URL, JWT_SECRET, JWT_REFRESH_SECRET, PORT, FRONTEND_URL, NODE_ENV
7. `apps/web/.env.example` — VITE_API_URL, VITE_WS_URL
8. `apps/api/tsconfig.json` — extends base, includes src/**
9. `apps/web/tsconfig.json` — extends base, includes vite/client types

> Note: Only files 1, 2, 3 are net-new root files. Total 9 files — count each app's package.json + tsconfig as 1 "logical group" per app.

---

## Acceptance Criteria

- [ ] `npm install` at repo root installs dependencies for all workspaces without errors
- [ ] `docker-compose up -d` starts a PostgreSQL 15 instance on port 5432 and Redis on port 6379
- [ ] TypeScript `strict: true` is enforced in base config
- [ ] All required environment variable keys are documented in `.env.example` files
- [ ] Workspace scripts are defined: `dev:api`, `dev:web`, `build:api`, `build:web`, `test`

---

## BDD Scenarios

_Infrastructure task — no BDD scenarios apply._

---

## Dependencies

_None — this is the foundational task._
