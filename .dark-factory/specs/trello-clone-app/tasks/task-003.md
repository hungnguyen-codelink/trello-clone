# Task-003: Shared Types Package (Zod Schemas + TypeScript Types)

**Task ID:** 003
**Title:** Create shared-types package with Zod validation schemas and shared TypeScript interfaces
**Estimated LOC:** ~180
**Estimated Time:** 30 min

---

## Description

Create a `packages/shared-types` npm workspace package that exports Zod schemas for all request/response bodies and inferred TypeScript types. These schemas are consumed by both the API (for validation) and the frontend (for form validation and type safety). Keeps a single source of truth for data shapes.

---

## Spec References

- `technical.md` §3 Repository & Project Structure (`packages/shared-types`)
- `technical.md` §6 REST API Contract (all request/response shapes)
- `technical.md` §2 (Zod ^3.x)

---

## Files to Create / Modify

1. `packages/shared-types/package.json` — package definition
2. `packages/shared-types/src/auth.ts` — RegisterSchema, LoginSchema, AuthUserSchema, AccessTokenResponseSchema
3. `packages/shared-types/src/board.ts` — CreateBoardSchema, UpdateBoardSchema, BoardSchema, BoardMemberSchema, InviteMemberSchema
4. `packages/shared-types/src/list.ts` — CreateListSchema, UpdateListSchema, ReorderListsSchema, ListSchema
5. `packages/shared-types/src/card.ts` — CreateCardSchema, UpdateCardSchema, MoveCardSchema, CardSchema, CardAssigneeSchema
6. `packages/shared-types/src/notification.ts` — NotificationSchema
7. `packages/shared-types/src/index.ts` — barrel export of all schemas and types

---

## Acceptance Criteria

- [ ] All Zod schemas match the validation rules in `technical.md §6`:
  - `name`: min 1, max 100 for users/boards/lists
  - `password`: min 8 characters
  - `email`: valid email format
  - `card.title`: max 200 characters
- [ ] Inferred TypeScript types exported alongside each schema (e.g., `export type RegisterInput = z.infer<typeof RegisterSchema>`)
- [ ] Package builds without TypeScript errors
- [ ] Both `apps/api` and `apps/web` can import from `@trello-clone/shared-types`
- [ ] `BoardRole` and `NotificationType` enums/literals exported

---

## BDD Scenarios

_Shared library task — no BDD scenarios apply directly._

---

## Dependencies

- **Task-001** (monorepo workspace, npm packages installed)
