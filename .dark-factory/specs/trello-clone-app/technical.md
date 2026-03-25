# Technical Spec: trello-clone-app

**Version:** 1.0
**Date:** 2026-03-23
**Status:** Draft
**Depends on:** [product.md](./product.md) · [functional.md](./functional.md)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Technology Stack](#2-technology-stack)
3. [Repository & Project Structure](#3-repository--project-structure)
4. [Data Models & Database Schema](#4-data-models--database-schema)
5. [Authentication & Session Strategy](#5-authentication--session-strategy)
6. [REST API Contract](#6-rest-api-contract)
7. [Real-Time Layer (WebSocket)](#7-real-time-layer-websocket)
8. [Frontend Architecture](#8-frontend-architecture)
9. [State Management](#9-state-management)
10. [Ordering Strategy (Drag & Drop)](#10-ordering-strategy-drag--drop)
11. [Progress Tracking Computation](#11-progress-tracking-computation)
12. [Error Handling Strategy](#12-error-handling-strategy)
13. [Security Considerations](#13-security-considerations)
14. [Performance Considerations](#14-performance-considerations)
15. [Infrastructure & Deployment](#15-infrastructure--deployment)
16. [Environment Variables](#16-environment-variables)
17. [Out of Scope / Future Work](#17-out-of-scope--future-work)

---

## 1. Architecture Overview

The application follows a **client–server architecture** with a dedicated real-time channel:

```
┌─────────────────────────────────────────────────┐
│                  Browser (SPA)                  │
│  React + Vite · Zustand · React Query · DnD Kit │
└────────────┬───────────────────┬────────────────┘
             │ HTTPS REST        │ WSS WebSocket
             ▼                   ▼
┌────────────────────────────────────────────────┐
│             Backend (Node.js / Express)        │
│  REST API · WebSocket Server (ws/Socket.IO)    │
│  JWT Auth · Zod Validation · Prisma ORM        │
└────────────────────┬───────────────────────────┘
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
  ┌───────────────┐     ┌──────────────┐
  │  PostgreSQL   │     │    Redis     │
  │  (primary DB) │     │ (sessions,   │
  │               │     │  pub/sub,    │
  │               │     │  presence)   │
  └───────────────┘     └──────────────┘
```

### Key Design Decisions

| Concern | Decision | Rationale |
|---|---|---|
| Real-time transport | WebSocket (Socket.IO) | Persistent bi-directional connection; automatic reconnect; room-based broadcasting |
| Presence tracking | Redis (TTL keys + pub/sub) | Fast in-memory expiry; survives server restarts in clustered deployment |
| Ordering of lists/cards | Fractional indexing (`order` float column) | O(1) reorder without renumbering; avoids integer gap depletion |
| Optimistic UI | Client-side only | Reduces perceived latency; rolled back on server error |
| Auth token strategy | Short-lived JWT access token (15 min) + long-lived refresh token (30 days) in HttpOnly cookie | Secure against XSS; refresh is transparent to the user |
| Database | PostgreSQL via Prisma | Strong relational integrity for boards/members/cards |

---

## 2. Technology Stack

### Backend

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | ≥ 20 LTS |
| Framework | Express.js | ^4.18 |
| WebSocket | Socket.IO | ^4.7 |
| ORM | Prisma | ^5.x |
| Database | PostgreSQL | ≥ 15 |
| Cache / Pub-Sub | Redis (ioredis) | ^5.x |
| Auth | jsonwebtoken + bcryptjs | ^9.x / ^2.x |
| Validation | Zod | ^3.x |
| Language | TypeScript | ^5.x |
| Testing | Vitest + Supertest | latest |

### Frontend

| Layer | Technology | Version |
|---|---|---|
| Framework | React | ^18.x |
| Build Tool | Vite | ^5.x |
| Routing | React Router v6 | ^6.x |
| Server State | TanStack Query (React Query) | ^5.x |
| Client State | Zustand | ^4.x |
| Real-time Client | Socket.IO Client | ^4.7 |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable | ^6.x |
| Styling | Tailwind CSS | ^3.x |
| Markdown Editor | @uiw/react-md-editor | ^3.x |
| Forms | React Hook Form + Zod | ^7.x |
| Language | TypeScript | ^5.x |
| Testing | Vitest + React Testing Library | latest |

### Infrastructure

| Service | Technology |
|---|---|
| Containerization | Docker + Docker Compose (dev) |
| CI/CD | GitHub Actions |
| Hosting (API) | Railway / Render (single server) |
| Hosting (SPA) | Vercel / Netlify |
| Database hosting | Railway PostgreSQL / Supabase |
| Redis hosting | Upstash Redis (serverless-friendly) |

---

## 3. Repository & Project Structure

**Monorepo** using npm workspaces:

```
trello-clone/
├── apps/
│   ├── api/                     # Express backend
│   │   ├── src/
│   │   │   ├── config/          # env, db, redis clients
│   │   │   ├── middleware/      # auth, error handler, validation
│   │   │   ├── modules/
│   │   │   │   ├── auth/        # routes, service, controller
│   │   │   │   ├── boards/
│   │   │   │   ├── lists/
│   │   │   │   ├── cards/
│   │   │   │   ├── members/
│   │   │   │   └── notifications/
│   │   │   ├── realtime/        # Socket.IO setup, event handlers
│   │   │   ├── utils/
│   │   │   └── app.ts           # Express app factory
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   └── package.json
│   └── web/                     # React frontend
│       ├── src/
│       │   ├── api/             # axios instance + query hooks
│       │   ├── components/      # shared UI components
│       │   ├── features/
│       │   │   ├── auth/
│       │   │   ├── dashboard/
│       │   │   ├── board/
│       │   │   ├── list/
│       │   │   ├── card/
│       │   │   └── presence/
│       │   ├── hooks/           # useSocket, useOptimistic, etc.
│       │   ├── pages/
│       │   ├── store/           # Zustand slices
│       │   ├── types/           # shared TS types (mirrored from API)
│       │   └── main.tsx
│       └── package.json
└── packages/
    └── shared-types/            # Zod schemas + TS types shared between apps
```

---

## 4. Data Models & Database Schema

### 4.1 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id             String           @id @default(cuid())
  email          String           @unique
  name           String
  passwordHash   String
  avatarColor    String           @default("#4C9BE8")   // deterministic color for avatar
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  boardMemberships  BoardMember[]
  cardAssignments   CardAssignee[]
  notifications     Notification[]
  refreshTokens     RefreshToken[]

  @@map("users")
}

model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("refresh_tokens")
}

model Board {
  id              String   @id @default(cuid())
  name            String   @db.VarChar(100)
  backgroundColor String   @default("#4C9BE8")
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  members  BoardMember[]
  lists    List[]

  @@map("boards")
}

model BoardMember {
  id        String      @id @default(cuid())
  boardId   String
  userId    String
  role      BoardRole   @default(MEMBER)
  joinedAt  DateTime    @default(now())

  board Board @relation(fields: [boardId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([boardId, userId])
  @@map("board_members")
}

enum BoardRole {
  ADMIN
  MEMBER
}

model List {
  id          String   @id @default(cuid())
  boardId     String
  name        String   @db.VarChar(100)
  order       Float                          // fractional index
  isDoneList  Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  board Board  @relation(fields: [boardId], references: [id], onDelete: Cascade)
  cards Card[]

  @@map("lists")
}

model Card {
  id          String    @id @default(cuid())
  listId      String
  title       String    @db.VarChar(200)
  description String?   @db.Text
  order       Float                          // fractional index within list
  dueDate     DateTime?
  labels      String[]  @default([])         // e.g. ["red", "green"]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  list      List           @relation(fields: [listId], references: [id], onDelete: Cascade)
  assignees CardAssignee[]

  @@map("cards")
}

model CardAssignee {
  id         String @id @default(cuid())
  cardId     String
  userId     String
  assignedAt DateTime @default(now())

  card Card @relation(fields: [cardId], references: [id], onDelete: Cascade)
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([cardId, userId])
  @@map("card_assignees")
}

model Notification {
  id        String           @id @default(cuid())
  userId    String           // recipient
  type      NotificationType
  boardId   String?
  cardId    String?
  actorId   String?          // user who triggered the action
  message   String
  read      Boolean          @default(false)
  createdAt DateTime         @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("notifications")
}

enum NotificationType {
  CARD_ASSIGNED
  ADDED_TO_BOARD
}
```

### 4.2 Redis Key Structure

| Key Pattern | Type | TTL | Purpose |
|---|---|---|---|
| `presence:board:{boardId}:{userId}` | String (timestamp) | 30 s | Heartbeat for active user on a board |
| `presence:board:{boardId}` | Set of userIds | — | Members currently viewing a board (maintained via heartbeat) |
| `rt:blacklist:{jti}` | String | = token TTL | Revoked access tokens (on logout) |

> **Heartbeat:** Clients emit a `heartbeat` WebSocket event every 15 seconds. The server refreshes the Redis TTL key. If TTL expires (no heartbeat for 30 s), presence is removed and a `user:left` event is broadcast.

---

## 5. Authentication & Session Strategy

### 5.1 Token Flow

```
POST /auth/login
  → 200: { accessToken: "JWT (15 min)" }
  → Set-Cookie: refreshToken=<opaque token>; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh

All protected requests:
  Authorization: Bearer <accessToken>

POST /auth/refresh   (called automatically by axios interceptor)
  → Cookie: refreshToken=...
  → 200: { accessToken: "new JWT" }

POST /auth/logout
  → Deletes refreshToken from DB; clears cookie
```

### 5.2 JWT Payload

```json
{
  "sub": "user_cuid",
  "email": "user@example.com",
  "name": "Jane Doe",
  "iat": 1711234567,
  "exp": 1711235467,
  "jti": "unique-token-id"
}
```

### 5.3 Auth Middleware (Express)

```
authenticateToken(req, res, next):
  1. Extract Bearer token from Authorization header.
  2. Verify JWT signature and expiry.
  3. Check Redis blacklist for jti (revoked tokens).
  4. Attach decoded payload to req.user.
  5. On failure: 401 Unauthorized.
```

### 5.4 Board Authorization Middleware

```
requireBoardAccess(role?: 'ADMIN' | 'MEMBER'):
  1. Extract boardId from req.params.
  2. Query BoardMember for (boardId, req.user.sub).
  3. If not found: 403 Forbidden.
  4. If role === 'ADMIN' and member.role !== 'ADMIN': 403 Forbidden.
  5. Attach boardMember to req.boardMember.
```

---

## 6. REST API Contract

### Base URL

```
/api/v1
```

All endpoints return JSON. All protected endpoints require `Authorization: Bearer <token>`.

### 6.1 Auth Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | No | Register new user |
| `POST` | `/auth/login` | No | Login, receive accessToken + set refresh cookie |
| `POST` | `/auth/refresh` | Cookie | Refresh access token |
| `POST` | `/auth/logout` | Yes | Invalidate session |
| `GET` | `/auth/me` | Yes | Get current user profile |

#### `POST /auth/register`

**Request:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securePass1"
}
```
**Validation (Zod):**
- `name`: string, min 1, max 100
- `email`: valid email format
- `password`: string, min 8 characters

**Response `201`:**
```json
{
  "accessToken": "<jwt>",
  "user": { "id": "cuid", "name": "Jane Doe", "email": "jane@example.com", "avatarColor": "#4C9BE8" }
}
```
+ `Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict`

**Errors:**
- `409 Conflict` — `{ "code": "EMAIL_TAKEN", "message": "An account with this email already exists." }`
- `422 Unprocessable Entity` — Zod validation errors array

---

#### `POST /auth/login`

**Request:** `{ "email": string, "password": string }`

**Response `200`:** Same shape as register `201`.

**Errors:**
- `401 Unauthorized` — `{ "code": "INVALID_CREDENTIALS", "message": "Invalid email or password." }`

---

### 6.2 Board Endpoints

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| `GET` | `/boards` | Yes | — | List boards for current user |
| `POST` | `/boards` | Yes | — | Create a board |
| `GET` | `/boards/:boardId` | Yes | Member | Get board with lists & cards |
| `PATCH` | `/boards/:boardId` | Yes | Admin | Update board name/color/doneListId |
| `DELETE` | `/boards/:boardId` | Yes | Admin | Delete board |
| `GET` | `/boards/:boardId/members` | Yes | Member | List board members |
| `POST` | `/boards/:boardId/members` | Yes | Admin | Invite member by email |
| `DELETE` | `/boards/:boardId/members/:userId` | Yes | Admin | Remove member |
| `PATCH` | `/boards/:boardId/members/:userId` | Yes | Admin | Promote/demote member role |

#### `GET /boards/:boardId` — Full Board Response

```json
{
  "id": "cuid",
  "name": "Project Alpha",
  "backgroundColor": "#4C9BE8",
  "updatedAt": "2026-03-23T10:00:00Z",
  "doneListId": "list_cuid_or_null",
  "members": [
    { "userId": "cuid", "name": "Jane", "email": "jane@example.com", "avatarColor": "#E84C4C", "role": "ADMIN", "cardCount": 3 }
  ],
  "lists": [
    {
      "id": "list_cuid",
      "name": "To Do",
      "order": 1.0,
      "isDoneList": false,
      "cardCount": 4,
      "cards": [
        {
          "id": "card_cuid",
          "title": "Fix login bug",
          "description": "Markdown string",
          "order": 1.0,
          "dueDate": "2026-03-28T00:00:00Z",
          "labels": ["red"],
          "assignees": [
            { "userId": "cuid", "name": "Jane", "avatarColor": "#4C9BE8" }
          ]
        }
      ]
    }
  ]
}
```

---

### 6.3 List Endpoints

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| `POST` | `/boards/:boardId/lists` | Yes | Member | Create list |
| `PATCH` | `/boards/:boardId/lists/:listId` | Yes | Member | Rename / reorder / mark as done |
| `DELETE` | `/boards/:boardId/lists/:listId` | Yes | Member | Delete list |
| `PATCH` | `/boards/:boardId/lists/reorder` | Yes | Member | Bulk reorder lists |

#### `POST /boards/:boardId/lists`

**Request:** `{ "name": "In Progress" }`

**Response `201`:**
```json
{ "id": "list_cuid", "name": "In Progress", "order": 3.0, "isDoneList": false, "boardId": "cuid" }
```

#### `PATCH /boards/:boardId/lists/reorder`

Used after drag-and-drop to persist new fractional indices in a single batch.

**Request:**
```json
{
  "updates": [
    { "id": "list_cuid_1", "order": 1.5 },
    { "id": "list_cuid_2", "order": 2.5 }
  ]
}
```
**Response `200`:** `{ "ok": true }`

---

### 6.4 Card Endpoints

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| `POST` | `/boards/:boardId/lists/:listId/cards` | Yes | Member | Create card |
| `PATCH` | `/cards/:cardId` | Yes | Member | Update card fields |
| `DELETE` | `/cards/:cardId` | Yes | Member | Delete card |
| `PATCH` | `/cards/reorder` | Yes | Member | Bulk reorder / move cards |
| `POST` | `/cards/:cardId/assignees` | Yes | Member | Assign member to card |
| `DELETE` | `/cards/:cardId/assignees/:userId` | Yes | Member | Unassign member from card |

#### `PATCH /cards/reorder`

Handles both same-list reorder and cross-list moves:

**Request:**
```json
{
  "cardId": "card_cuid",
  "targetListId": "list_cuid",
  "newOrder": 2.5
}
```
**Response `200`:** `{ "ok": true }`

---

### 6.5 Notification Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/notifications` | Yes | Get unread + recent (last 20) notifications |
| `PATCH` | `/notifications/:id/read` | Yes | Mark single notification as read |
| `PATCH` | `/notifications/read-all` | Yes | Mark all as read |

---

### 6.6 Standard Error Response Shape

```json
{
  "code": "ERROR_CODE_CONSTANT",
  "message": "Human-readable description",
  "errors": [                           // present only for 422 validation errors
    { "field": "email", "message": "Invalid email format" }
  ]
}
```

| HTTP Code | Meaning |
|---|---|
| `400` | Bad Request (malformed JSON) |
| `401` | Unauthorized (missing/expired token) |
| `403` | Forbidden (not a board member / insufficient role) |
| `404` | Resource Not Found |
| `409` | Conflict (duplicate email, already a member) |
| `422` | Validation error |
| `429` | Rate limit exceeded |
| `500` | Internal Server Error |

---

## 7. Real-Time Layer (WebSocket)

### 7.1 Socket.IO Rooms

Each board gets a dedicated Socket.IO room: `board:{boardId}`.

On connection, the server authenticates via `auth.token` sent in the handshake:

```ts
// Client
const socket = io(API_URL, {
  auth: { token: accessToken },
  transports: ['websocket'],
});

// Server (middleware)
io.use((socket, next) => {
  verifyAccessToken(socket.handshake.auth.token)
    .then(user => { socket.data.user = user; next(); })
    .catch(() => next(new Error('UNAUTHORIZED')));
});
```

### 7.2 Client → Server Events

| Event | Payload | Description |
|---|---|---|
| `board:join` | `{ boardId }` | Join a board room + register presence |
| `board:leave` | `{ boardId }` | Leave a board room + deregister presence |
| `heartbeat` | `{ boardId }` | Refresh presence TTL in Redis (every 15 s) |
| `card:editing` | `{ boardId, cardId }` | User opens card detail modal |
| `card:editing-stop` | `{ boardId, cardId }` | User closes card detail modal |
| `card:dragging` | `{ boardId, cardId }` | User starts dragging a card |
| `card:dragging-stop` | `{ boardId, cardId }` | User drops or cancels drag |

### 7.3 Server → Client Events

These are broadcast to all members of `board:{boardId}` (excluding the emitter for mutation events):

| Event | Payload | Trigger |
|---|---|---|
| `list:created` | `List` object | New list created |
| `list:updated` | `{ id, ...changedFields }` | List renamed, reordered, done-marked |
| `list:deleted` | `{ id }` | List deleted |
| `lists:reordered` | `{ updates: [{id, order}] }` | Bulk list reorder |
| `card:created` | `Card` object | New card created |
| `card:updated` | `{ id, ...changedFields }` | Card edited (title, desc, due, labels) |
| `card:deleted` | `{ id, listId }` | Card deleted |
| `card:moved` | `{ id, targetListId, newOrder }` | Card moved between/within lists |
| `card:assignee-added` | `{ cardId, user }` | Assignee added |
| `card:assignee-removed` | `{ cardId, userId }` | Assignee removed |
| `board:updated` | `{ id, ...changedFields }` | Board renamed/recolored |
| `board:deleted` | `{ id }` | Board deleted |
| `board:member-added` | `{ boardId, user }` | New member invited |
| `board:member-removed` | `{ boardId, userId }` | Member removed |
| `presence:updated` | `{ boardId, users: User[] }` | Active user list changed |
| `user:editing-card` | `{ cardId, user }` | Another user opened card modal |
| `user:editing-card-stop` | `{ cardId, userId }` | Another user closed card modal |
| `user:dragging-card` | `{ cardId, user }` | Another user started dragging |
| `user:dragging-card-stop` | `{ cardId, userId }` | Another user stopped dragging |
| `notification:new` | `Notification` object | Sent only to the specific recipient's socket room `user:{userId}` |

### 7.4 Presence Implementation

```
board:join handler:
  1. socket.join(`board:${boardId}`)
  2. SETEX `presence:board:{boardId}:{userId}` 30 <timestamp>
  3. SADD `presence:board:{boardId}` userId
  4. Fetch all present users, emit `presence:updated` to room.

heartbeat handler:
  1. SETEX `presence:board:{boardId}:{userId}` 30 <timestamp>  // refresh TTL

board:leave / disconnect handler:
  1. socket.leave(`board:${boardId}`)
  2. DEL `presence:board:{boardId}:{userId}`
  3. SREM `presence:board:{boardId}` userId
  4. Emit `presence:updated` to room.

Redis keyspace expiry listener (on __keyevent@0__:expired):
  1. Parse boardId + userId from expired key.
  2. SREM `presence:board:{boardId}` userId.
  3. Emit `presence:updated` to room.
```

---

## 8. Frontend Architecture

### 8.1 Routing

Using React Router v6 with a `<ProtectedRoute>` wrapper:

```
/                     → <LandingPage>
/login                → <LoginPage>
/register             → <RegisterPage>
/dashboard            → <ProtectedRoute> → <DashboardPage>
/board/:boardId       → <ProtectedRoute> → <BoardPage>
*                     → <NotFoundPage>
```

`<ProtectedRoute>`: Reads auth state from Zustand. If not authenticated, redirects to `/login?redirect=<current-path>`.

### 8.2 Component Tree (Board Page)

```
<BoardPage>
  ├── <BoardHeader>
  │   ├── <BoardTitle>          (inline editable for Admin)
  │   ├── <ProgressBar>
  │   ├── <ActiveUsersBar>      (presence avatars)
  │   └── <BoardSettingsButton>
  ├── <BoardSidebar>            (collapsible, member workload summary)
  ├── <ListContainer>           (DndContext from @dnd-kit)
  │   ├── <List> × N
  │   │   ├── <ListHeader>      (inline editable title + card count badge)
  │   │   ├── <SortableContext>
  │   │   │   └── <Card> × N
  │   │   │       ├── <CardThumbnail>
  │   │   │       ├── <DueDateBadge>
  │   │   │       ├── <LabelStrips>
  │   │   │       └── <AssigneeAvatars>
  │   │   └── <AddCardInput>
  │   └── <AddListInput>
  └── <CardDetailModal>         (portal, opens when card is clicked)
```

### 8.3 Data Fetching Strategy

- `useQuery(['board', boardId], fetchBoard)` — initial load of full board data.
- React Query cache is used as the source of truth for server state.
- WebSocket events mutate the React Query cache directly via `queryClient.setQueryData` (no refetch needed for real-time updates).
- `useMutation` hooks wrap all write operations; `onMutate` performs optimistic update, `onError` rolls back via cached snapshot, `onSettled` re-invalidates if needed.

---

## 9. State Management

### 9.1 Zustand Slices

| Slice | Contents |
|---|---|
| `authStore` | `user`, `accessToken`, `isAuthenticated`, `login()`, `logout()`, `refreshToken()` |
| `socketStore` | `socket` instance, `isConnected`, `connect()`, `disconnect()` |
| `presenceStore` | `activeUsers: Map<boardId, User[]>`, `editingCards: Map<cardId, User>`, `draggingCards: Map<cardId, User>` |
| `uiStore` | `openCardId`, `isSidebarOpen`, `toasts: Toast[]`, `addToast()`, `removeToast()` |
| `notificationStore` | `notifications: Notification[]`, `unreadCount` |

### 9.2 React Query Cache Keys

```ts
queryKeys = {
  boards: () => ['boards'],
  board: (id: string) => ['boards', id],
  notifications: () => ['notifications'],
}
```

### 9.3 Optimistic Update Pattern

```ts
// Example: move card
const moveCardMutation = useMutation({
  mutationFn: (payload) => api.cards.reorder(payload),
  onMutate: async (payload) => {
    await queryClient.cancelQueries(queryKeys.board(boardId));
    const previousBoard = queryClient.getQueryData(queryKeys.board(boardId));
    queryClient.setQueryData(queryKeys.board(boardId), (old) =>
      applyCardMove(old, payload)  // pure function
    );
    return { previousBoard };
  },
  onError: (_err, _vars, context) => {
    queryClient.setQueryData(queryKeys.board(boardId), context.previousBoard);
    addToast({ type: 'error', message: 'Failed to move card. Please try again.' });
  },
});
```

### 9.4 WebSocket → Cache Synchronization

A `useBoardSync(boardId)` hook subscribes to all board-scoped socket events and patches React Query cache:

```ts
socket.on('card:moved', ({ id, targetListId, newOrder }) => {
  queryClient.setQueryData(queryKeys.board(boardId), (old) =>
    applyCardMove(old, { id, targetListId, newOrder })
  );
});
// ... similar handlers for all server events
```

This ensures that when the server broadcasts a change made by another user, the cache is updated without triggering a full refetch.

---

## 10. Ordering Strategy (Drag & Drop)

### 10.1 Fractional Indexing

Lists and cards use a `Float` `order` column. On initial creation, orders are assigned as `1.0, 2.0, 3.0, ...`.

When an item is moved between positions A and B:
```
newOrder = (orderOfItemBefore + orderOfItemAfter) / 2
```

If the gap becomes too small (< `1e-9`), a **reindex** is triggered: all items in the list/board are renumbered with integer gaps of `1.0`.

### 10.2 dnd-kit Setup

- `<DndContext onDragEnd={handleDragEnd}>` wraps the entire board.
- `<SortableContext items={listIds} strategy={horizontalListSortingStrategy}>` for lists.
- Each `<List>` contains its own `<SortableContext items={cardIds} strategy={verticalListSortingStrategy}>`.
- Drag overlay (`<DragOverlay>`) renders a ghost of the dragged item.
- On `onDragEnd`:
  1. Compute new fractional `order`.
  2. Dispatch optimistic update to React Query cache.
  3. Call `PATCH /cards/reorder` or `PATCH /boards/:boardId/lists/reorder`.

---

## 11. Progress Tracking Computation

Progress is computed **client-side** from the React Query cache, not via a dedicated API endpoint. This avoids an extra round-trip and updates in real time as the cache changes.

```ts
// useBoardProgress.ts
export function useBoardProgress(boardId: string) {
  return useQuery({
    queryKey: queryKeys.board(boardId),
    select: (board: Board) => {
      const doneList =
        board.lists.find(l => l.isDoneList) ??
        board.lists.reduce((prev, cur) => (cur.order > prev.order ? cur : prev), board.lists[0]);

      const totalCards = board.lists.flatMap(l => l.cards).length;
      const doneCards = doneList?.cards.length ?? 0;

      return {
        doneCards,
        totalCards,
        percentage: totalCards === 0 ? 0 : Math.round((doneCards / totalCards) * 100),
        doneListId: doneList?.id ?? null,
      };
    },
  });
}
```

**Due date badge logic** runs in the `<Card>` component:
```ts
const now = Date.now();
const dueMs = card.dueDate ? new Date(card.dueDate).getTime() : null;
const isInDoneList = card.listId === doneListId;

const badge =
  isInDoneList ? 'done'
  : dueMs && dueMs < now ? 'overdue'
  : dueMs && dueMs - now < 24 * 60 * 60 * 1000 ? 'due-soon'
  : 'none';
```

---

## 12. Error Handling Strategy

### 12.1 Backend

- All route handlers are wrapped with an `asyncHandler` utility that catches rejected Promises and forwards to Express error middleware.
- A global error handler middleware normalizes errors into the standard response shape.
- Prisma `P2002` (unique constraint) → `409 Conflict`.
- Prisma `P2025` (record not found) → `404 Not Found`.
- Zod validation failures → `422 Unprocessable Entity` with field-level error array.
- Unexpected errors → `500 Internal Server Error` (stack trace logged, not exposed to client).

### 12.2 Frontend

| Scenario | Handling |
|---|---|
| API 401 | axios interceptor calls `POST /auth/refresh`; if refresh fails, log out user and redirect to `/login`. |
| API 4xx (non-401) | `useMutation.onError` rolls back optimistic update + shows error toast. |
| API 5xx | Error toast: *"Something went wrong. Please try again."* |
| WebSocket disconnect | Persistent yellow banner (managed in `socketStore`). Board interactions disabled. On reconnect, `queryClient.invalidateQueries(queryKeys.board(boardId))` to re-sync state. |
| Board deleted while viewing | Server emits `board:deleted`. Client shows full-page overlay and redirects to dashboard. |
| Removed from board while viewing | Server emits `board:member-removed` with the user's ID. Client checks if it matches `authStore.user.id`, shows full-page overlay. |
| Request timeout (> 10 s) | axios `timeout: 10000` config. On timeout, `onError` rolls back + error toast. |
| Limits exceeded (50 lists / 500 cards) | API returns `422` with specific `code: "LIMIT_EXCEEDED"`. Frontend hides the add input and shows inline error. |

---

## 13. Security Considerations

| Concern | Mitigation |
|---|---|
| XSS | HttpOnly cookie for refresh token; React escapes JSX by default; markdown rendered via DOMPurify sanitization |
| CSRF | SameSite=Strict on refresh cookie; access token in Authorization header (not cookie) |
| Password storage | `bcryptjs` with salt rounds = 12 |
| SQL injection | Parameterized queries via Prisma ORM |
| Unauthorized board access | `requireBoardAccess` middleware on every board/list/card route |
| WebSocket auth | JWT verified on every socket handshake; board-level room join validates membership in DB |
| Rate limiting | `express-rate-limit`: 10 req/min on `/auth/login` and `/auth/register`; 200 req/min on general API |
| Sensitive data exposure | Password hash never returned in any API response; error messages on login are generic |
| Token revocation | On logout, `jti` is added to Redis blacklist with TTL matching token's remaining lifetime |
| HTTPS | Enforced in production; `Strict-Transport-Security` header |
| CORS | Allow-list of frontend origin(s) only; credentials allowed for refresh token cookie |

---

## 14. Performance Considerations

### 14.1 Database

- **Indexes:**
  - `BoardMember(boardId, userId)` — UNIQUE (already enforced by schema)
  - `BoardMember(userId)` — for dashboard query (all boards of a user)
  - `List(boardId, order)` — for ordered list fetch
  - `Card(listId, order)` — for ordered card fetch
  - `Notification(userId, read, createdAt)` — for notification feed
- The `GET /boards/:boardId` endpoint uses a **single Prisma query** with nested `include` to avoid N+1 (lists → cards → assignees).

### 14.2 Frontend

- **Code splitting:** Each page-level component is lazy-loaded via `React.lazy`.
- **Skeleton screens** shown during board load to meet the < 2 s time-to-interactive target.
- **Memoization:** `<Card>` components wrapped with `React.memo`; `applyCardMove` and similar patch functions are pure and memoized.
- **Virtualization (future):** If a list exceeds ~100 cards, `@tanstack/react-virtual` can be added for the card list.

### 14.3 Real-Time

- Socket.IO uses WebSocket transport only (no long-polling fallback) to reduce overhead.
- Only **delta events** are broadcast (not full board re-fetch) to minimize payload size.
- Presence heartbeat interval: 15 s (not too frequent; Redis TTL: 30 s provides 2x grace period).

---

## 15. Infrastructure & Deployment

### 15.1 Docker Compose (Development)

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: trello_clone
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - pg_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  api:
    build: ./apps/api
    ports:
      - "4000:4000"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/trello_clone
      REDIS_URL: redis://redis:6379
    depends_on:
      - postgres
      - redis

  web:
    build: ./apps/web
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: http://localhost:4000

volumes:
  pg_data:
```

### 15.2 CI/CD Pipeline (GitHub Actions)

```
on: push to main / PR

jobs:
  lint-and-test:
    - Install dependencies
    - Run ESLint + TypeScript check
    - Run Vitest (unit + integration tests)
    - Run Prisma migrate deploy on test DB

  deploy-api:
    needs: lint-and-test
    - Push to Railway (or Render) via deploy hook

  deploy-web:
    needs: lint-and-test
    - Push to Vercel via vercel CLI
```

### 15.3 Production Architecture

- Single API server (vertically scaled for v1; horizontal scaling requires sticky sessions or Redis adapter for Socket.IO — implement with `@socket.io/redis-adapter` when needed).
- Static frontend served from Vercel CDN.
- Database and Redis on managed cloud services (Railway / Supabase / Upstash).

---

## 16. Environment Variables

### API (`apps/api/.env`)

```bash
# Database
DATABASE_URL="postgresql://user:pass@host:5432/trello_clone"

# Redis
REDIS_URL="redis://localhost:6379"

# JWT
JWT_ACCESS_SECRET="<random 64-byte hex>"
JWT_REFRESH_SECRET="<random 64-byte hex>"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="30d"

# Server
PORT=4000
NODE_ENV=development

# CORS
CORS_ORIGIN="http://localhost:5173"
```

### Web (`apps/web/.env`)

```bash
VITE_API_URL="http://localhost:4000"
VITE_WS_URL="http://localhost:4000"
```

---

## 17. Out of Scope / Future Work

The following are **not implemented in v1** but the architecture explicitly supports:

| Feature | Notes |
|---|---|
| Email notifications | Add `nodemailer` + email queue (BullMQ) on card assignment |
| File attachments | Add S3 presigned URL upload endpoint; store `attachments` relation on `Card` |
| Board templates | Add a `template: Boolean` flag on `Board`; clone endpoint |
| Search | Add PostgreSQL full-text search index on `Card.title` + `Card.description` |
| Activity log | Add `Activity` model; populate on every mutation; expose `/boards/:id/activity` endpoint |
| Third-party OAuth | Add Passport.js strategies (Google, GitHub) |
| Horizontal API scaling | Enable `@socket.io/redis-adapter` for multi-instance Socket.IO |
| Card checklists | Add `ChecklistItem` model with `completed` boolean, related to `Card` |
| Mobile native apps | React Native app sharing the same API |

---

*End of Technical Spec v1.0*
