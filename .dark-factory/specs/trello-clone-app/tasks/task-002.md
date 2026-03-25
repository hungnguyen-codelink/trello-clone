# Task-002: Prisma Schema & Database Migration

**Task ID:** 002
**Title:** Define Prisma schema with all models and run initial migration
**Estimated LOC:** ~120
**Estimated Time:** 30 min

---

## Description

Create the Prisma schema file with all data models (`User`, `RefreshToken`, `Board`, `BoardMember`, `List`, `Card`, `CardAssignee`, `Notification`) as specified in the technical spec. Generate and run the initial migration. Create a seed script with sample data for development.

---

## Spec References

- `technical.md` §4.1 Prisma Schema (complete schema definition)
- `technical.md` §4.2 Redis Key Structure
- `technical.md` §2 (Prisma ^5.x, PostgreSQL ≥ 15)

---

## Files to Create / Modify

1. `apps/api/prisma/schema.prisma` — full schema with all models, enums, relations, and constraints
2. `apps/api/prisma/seed.ts` — seed 2 users, 1 board, 3 lists, 5 cards

---

## Acceptance Criteria

- [ ] `npx prisma migrate dev --name init` runs without errors against a local PostgreSQL 15 instance
- [ ] All 7 tables are created: `users`, `refresh_tokens`, `boards`, `board_members`, `lists`, `cards`, `card_assignees`, `notifications`
- [ ] `BoardRole` enum has `ADMIN` and `MEMBER` values
- [ ] `NotificationType` enum has `CARD_ASSIGNED` and `ADDED_TO_BOARD` values
- [ ] `List.order` and `Card.order` are `Float` columns for fractional indexing
- [ ] `List.isDoneList` defaults to `false`
- [ ] Cascading deletes are configured: Board→List→Card, User→BoardMember, Card→CardAssignee
- [ ] `@@unique([boardId, userId])` constraint on `BoardMember`
- [ ] `@@unique([cardId, userId])` constraint on `CardAssignee`
- [ ] `npx prisma db seed` successfully creates test records
- [ ] `npx prisma generate` produces the Prisma client without errors

---

## BDD Scenarios

_Database infrastructure task — no BDD scenarios apply._

---

## Dependencies

- **Task-001** (monorepo setup, `apps/api/package.json` with Prisma dependency)
