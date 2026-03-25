# Design Document

## Overview

Enterprise-Lite Analytics Kanban (ELAK) is a full-stack real-time collaborative Kanban board with analytics capabilities. The system consists of a React SPA frontend, a FastAPI WebSocket-enabled backend, and a PostgreSQL database, all orchestrated via Docker Compose. The architecture prioritizes real-time collaboration, data integrity through transactional event logging, and analytics via SQL aggregations.

## Steering Document Alignment

### Technical Standards (tech.md)
No tech.md steering document exists yet. This design establishes the foundational technical patterns for the project:
- **Backend**: Python 3.11+ with FastAPI, async/await, Pydantic models, SQLAlchemy ORM
- **Frontend**: React 18+ with TypeScript, Tailwind CSS, Recharts, dnd-kit
- **Database**: PostgreSQL 15+ with Alembic migrations
- **Auth**: JWT (HS256) with python-jose
- **Real-time**: Native WebSockets via FastAPI

### Project Structure (structure.md)
No structure.md exists yet. This design defines the canonical project layout (see Project Structure section below).

## Code Reuse Analysis

This is a greenfield project — no existing application code to leverage. All components will be built from scratch following the patterns defined in this design.

### Existing Components to Leverage
- None (fresh repository)

### Integration Points
- **PostgreSQL**: Primary data store for all entities and event logs
- **WebSocket**: Real-time communication channel for presence and board updates
- **JWT**: Shared auth mechanism across REST API and WebSocket connections

## Project Structure

```
trello-clone/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── app/
│   │   ├── main.py                  # FastAPI app entry point
│   │   ├── config.py                # Settings & env vars
│   │   ├── database.py              # SQLAlchemy engine & session
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── board.py
│   │   │   ├── column.py
│   │   │   ├── card.py
│   │   │   └── event_log.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── board.py
│   │   │   ├── column.py
│   │   │   ├── card.py
│   │   │   └── event_log.py
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── boards.py
│   │   │   ├── columns.py
│   │   │   ├── cards.py
│   │   │   └── analytics.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── auth_service.py
│   │   │   ├── board_service.py
│   │   │   ├── card_service.py
│   │   │   └── analytics_service.py
│   │   ├── websocket/
│   │   │   ├── __init__.py
│   │   │   ├── manager.py           # ConnectionManager
│   │   │   └── handlers.py          # Message handlers
│   │   └── middleware/
│   │       ├── __init__.py
│   │       └── auth.py              # JWT dependency
│   └── tests/
│       ├── conftest.py
│       ├── test_auth.py
│       ├── test_boards.py
│       ├── test_cards.py
│       ├── test_analytics.py
│       └── test_websocket.py
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── api/
│       │   ├── client.ts             # Axios instance with JWT
│       │   ├── boards.ts
│       │   ├── cards.ts
│       │   └── analytics.ts
│       ├── components/
│       │   ├── Board/
│       │   │   ├── Board.tsx
│       │   │   ├── Column.tsx
│       │   │   ├── Card.tsx
│       │   │   └── WipIndicator.tsx
│       │   ├── Presence/
│       │   │   ├── OnlineUsers.tsx
│       │   │   └── CardHoverIndicator.tsx
│       │   ├── Analytics/
│       │   │   ├── AnalyticsDashboard.tsx
│       │   │   ├── CumulativeFlowDiagram.tsx
│       │   │   └── LeadTimeDisplay.tsx
│       │   ├── Auth/
│       │   │   └── JoinForm.tsx
│       │   └── common/
│       │       ├── ErrorToast.tsx
│       │       └── Layout.tsx
│       ├── hooks/
│       │   ├── useWebSocket.ts
│       │   ├── useBoard.ts
│       │   ├── usePresence.ts
│       │   └── useAuth.ts
│       ├── store/
│       │   ├── boardStore.ts          # Zustand store
│       │   └── presenceStore.ts
│       ├── types/
│       │   └── index.ts
│       └── utils/
│           └── auth.ts               # JWT localStorage helpers
└── README.md
```

## Architecture

```mermaid
graph TD
    subgraph Frontend["Frontend (React + Vite)"]
        UI[React Components]
        DND[dnd-kit DnD]
        WS_CLIENT[WebSocket Client]
        STORE[Zustand Store]
        API_CLIENT[Axios API Client]
    end

    subgraph Backend["Backend (FastAPI)"]
        REST[REST API Routers]
        WS_SERVER[WebSocket Manager]
        SERVICES[Service Layer]
        AUTH[JWT Auth Middleware]
        ORM[SQLAlchemy Models]
    end

    subgraph Database["PostgreSQL"]
        TABLES[(Users, Boards, Columns, Cards, Event_Log)]
    end

    UI --> DND
    UI --> STORE
    DND -->|optimistic update| STORE
    STORE --> API_CLIENT
    API_CLIENT -->|HTTP REST| AUTH
    AUTH --> REST
    REST --> SERVICES
    SERVICES --> ORM
    ORM --> TABLES

    WS_CLIENT <-->|WebSocket| WS_SERVER
    WS_SERVER --> SERVICES
    SERVICES -->|broadcast| WS_SERVER
```

### Request Flow: Card Move

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant S as Zustand Store
    participant API as FastAPI REST
    participant DB as PostgreSQL
    participant WS as WebSocket Manager
    participant O as Other Users

    U->>S: Drag card to new column
    S->>S: Optimistic update (move card locally)
    S->>API: PATCH /api/cards/{id}/move
    API->>DB: BEGIN TRANSACTION
    API->>DB: Check WIP limit on target column
    alt WIP limit exceeded
        DB-->>API: Column full
        API-->>S: 403 Forbidden
        S->>S: Roll back to previous state
        S->>U: Show error toast
    else WIP limit OK
        API->>DB: UPDATE cards SET column_id = ?
        API->>DB: INSERT INTO event_log (...)
        API->>DB: COMMIT
        DB-->>API: Success
        API-->>S: 200 OK
        API->>WS: Broadcast card_moved event
        WS->>O: card_moved { card_id, to_column }
    end
```

## Components and Interfaces

### Backend Components

#### Component: FastAPI Application (`app/main.py`)
- **Purpose:** Application entry point, mounts routers and WebSocket endpoint
- **Interfaces:** `GET /health`, mounts all routers under `/api/`, WebSocket at `/ws/{board_id}`
- **Dependencies:** All routers, database session, CORS middleware

#### Component: Auth Service (`app/services/auth_service.py`)
- **Purpose:** JWT token creation and validation
- **Interfaces:**
  - `create_token(user_id: int, username: str) -> str`
  - `verify_token(token: str) -> TokenPayload`
  - `get_current_user(token: str, db: Session) -> User` (FastAPI dependency)
- **Dependencies:** python-jose, app config

#### Component: Board Service (`app/services/board_service.py`)
- **Purpose:** CRUD operations for boards and columns
- **Interfaces:**
  - `create_board(name: str, owner_id: int) -> Board`
  - `get_board(board_id: int) -> Board` (with columns and cards eager-loaded)
  - `create_column(board_id: int, title: str, order_index: int, wip_limit: int | None) -> Column`
  - `reorder_columns(board_id: int, column_order: list[int]) -> None`
- **Dependencies:** SQLAlchemy session

#### Component: Card Service (`app/services/card_service.py`)
- **Purpose:** Card CRUD and move logic with transactional event logging
- **Interfaces:**
  - `create_card(column_id: int, title: str, ...) -> Card`
  - `move_card(card_id: int, to_column_id: int, user_id: int) -> Card` — executes within a transaction: checks WIP limit, updates card, inserts event log
  - `update_card(card_id: int, updates: CardUpdate) -> Card`
- **Dependencies:** SQLAlchemy session, WebSocket manager (for broadcast)

#### Component: Analytics Service (`app/services/analytics_service.py`)
- **Purpose:** Compute analytics from event log data
- **Interfaces:**
  - `get_cumulative_flow(board_id: int, start_date: date, end_date: date) -> list[CFDDataPoint]`
  - `get_average_lead_time(board_id: int) -> float` (in hours)
- **Dependencies:** SQLAlchemy session (raw SQL for complex aggregations)

#### Component: WebSocket Manager (`app/websocket/manager.py`)
- **Purpose:** Manage WebSocket connections per board, handle presence and broadcasts
- **Interfaces:**
  - `connect(board_id: int, user_id: int, websocket: WebSocket) -> None`
  - `disconnect(board_id: int, user_id: int) -> None`
  - `broadcast(board_id: int, message: dict, exclude_user: int | None) -> None`
  - `get_online_users(board_id: int) -> list[UserPresence]`
- **Dependencies:** None (in-memory connection registry)

### Frontend Components

#### Component: Board (`components/Board/Board.tsx`)
- **Purpose:** Main Kanban board view with drag-and-drop columns
- **Interfaces:** Props: `boardId: string`
- **Dependencies:** dnd-kit DndContext, Column component, Zustand board store

#### Component: Column (`components/Board/Column.tsx`)
- **Purpose:** Single column with card list and WIP indicator
- **Interfaces:** Props: `column: ColumnType, cards: CardType[]`
- **Dependencies:** dnd-kit Droppable, Card component, WipIndicator

#### Component: Card (`components/Board/Card.tsx`)
- **Purpose:** Draggable card with priority badge and user hover indicator
- **Interfaces:** Props: `card: CardType, hoveredBy?: UserPresence`
- **Dependencies:** dnd-kit Draggable, CardHoverIndicator

#### Component: AnalyticsDashboard (`components/Analytics/AnalyticsDashboard.tsx`)
- **Purpose:** Analytics view with CFD chart and lead time metrics
- **Interfaces:** Props: `boardId: string`
- **Dependencies:** Recharts, analytics API client

#### Component: JoinForm (`components/Auth/JoinForm.tsx`)
- **Purpose:** Guest join form for entering display name
- **Interfaces:** Props: `boardId: string, onJoin: (token: string) => void`
- **Dependencies:** Auth API client

#### Component: Zustand Board Store (`store/boardStore.ts`)
- **Purpose:** Client-side state for board data with optimistic update support
- **Interfaces:**
  - `state: { board, columns, cards, isLoading, error }`
  - `actions: { fetchBoard, moveCardOptimistic, rollbackMove, updateFromServer }`
- **Dependencies:** API client

#### Component: useWebSocket Hook (`hooks/useWebSocket.ts`)
- **Purpose:** WebSocket connection lifecycle and message routing
- **Interfaces:** `useWebSocket(boardId: string, token: string) -> { isConnected, sendMessage }`
- **Dependencies:** Zustand stores (board + presence)

## Data Models

### User
```
- id: SERIAL PRIMARY KEY
- username: VARCHAR(100) NOT NULL
- avatar_url: VARCHAR(500) NULLABLE
- color_code: VARCHAR(7) NOT NULL DEFAULT '#3B82F6'
- created_at: TIMESTAMP DEFAULT NOW()
```

### Board
```
- id: SERIAL PRIMARY KEY
- name: VARCHAR(200) NOT NULL
- created_at: TIMESTAMP DEFAULT NOW()
- owner_id: INTEGER REFERENCES users(id) ON DELETE CASCADE
```

### Column
```
- id: SERIAL PRIMARY KEY
- board_id: INTEGER REFERENCES boards(id) ON DELETE CASCADE
- title: VARCHAR(200) NOT NULL
- order_index: INTEGER NOT NULL
- wip_limit: INTEGER NULLABLE (NULL = no limit)
- UNIQUE(board_id, order_index)
```

### Card
```
- id: SERIAL PRIMARY KEY
- column_id: INTEGER REFERENCES columns(id) ON DELETE CASCADE
- title: VARCHAR(500) NOT NULL
- description: TEXT NULLABLE
- priority: VARCHAR(4) NOT NULL CHECK (priority IN ('Low', 'Med', 'High')) DEFAULT 'Med'
- assigned_user_id: INTEGER REFERENCES users(id) ON DELETE SET NULL NULLABLE
- created_at: TIMESTAMP DEFAULT NOW()
- updated_at: TIMESTAMP DEFAULT NOW()
```

### EventLog
```
- id: SERIAL PRIMARY KEY
- card_id: INTEGER REFERENCES cards(id) ON DELETE CASCADE
- from_column_id: INTEGER REFERENCES columns(id) ON DELETE SET NULL NULLABLE
- to_column_id: INTEGER REFERENCES columns(id) ON DELETE SET NULL NULLABLE
- timestamp: TIMESTAMP DEFAULT NOW()
- user_id: INTEGER REFERENCES users(id) ON DELETE SET NULL
- INDEX(card_id, timestamp)
- INDEX(to_column_id, timestamp)
```

## API Design

### REST Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/join/{board_id}` | Join board as guest | No |
| GET | `/api/boards/{board_id}` | Get board with columns & cards | Yes |
| POST | `/api/boards` | Create new board | Yes |
| POST | `/api/boards/{board_id}/columns` | Add column to board | Yes |
| PUT | `/api/boards/{board_id}/columns/reorder` | Reorder columns | Yes |
| PUT | `/api/columns/{column_id}` | Update column (title, wip_limit) | Yes |
| POST | `/api/columns/{column_id}/cards` | Create card in column | Yes |
| PATCH | `/api/cards/{card_id}` | Update card details | Yes |
| PATCH | `/api/cards/{card_id}/move` | Move card to column | Yes |
| GET | `/api/boards/{board_id}/analytics/cfd` | Cumulative flow data | Yes |
| GET | `/api/boards/{board_id}/analytics/lead-time` | Average lead time | Yes |

### WebSocket Protocol

**Endpoint:** `ws://host/ws/{board_id}?token={jwt}`

**Client → Server Messages:**
```json
{ "type": "card_hover", "card_id": 123 }
{ "type": "card_unhover", "card_id": 123 }
```

**Server → Client Messages:**
```json
{ "type": "user_joined", "user": { "id": 1, "username": "...", "color_code": "#..." } }
{ "type": "user_left", "user_id": 1 }
{ "type": "card_moved", "card_id": 123, "from_column_id": 1, "to_column_id": 2, "user_id": 1 }
{ "type": "card_hover", "card_id": 123, "user": { "id": 1, "username": "...", "color_code": "#..." } }
{ "type": "card_unhover", "card_id": 123, "user_id": 1 }
{ "type": "card_created", "card": { ... } }
{ "type": "card_updated", "card": { ... } }
{ "type": "board_updated", "board": { ... } }
```

## Error Handling

### Error Scenarios

1. **WIP Limit Exceeded**
   - **Handling:** Backend returns `403 Forbidden` with `{"detail": "Column WIP limit reached"}`. Frontend checks WIP before API call and rejects drag visually.
   - **User Impact:** Card snaps back to original column. Toast shows "Column is at capacity".

2. **Concurrent Card Move Conflict**
   - **Handling:** Backend uses `SELECT ... FOR UPDATE` on the card row. Second concurrent request finds the card already moved and returns `409 Conflict`.
   - **User Impact:** Card rolls back to its server-confirmed position. Toast shows "Card was moved by another user".

3. **WebSocket Disconnection**
   - **Handling:** Client reconnects with exponential backoff (1s, 2s, 4s, max 30s). On reconnect, client fetches full board state via REST to sync.
   - **User Impact:** Brief "Reconnecting..." indicator. Board state refreshes on reconnect.

4. **Invalid/Expired JWT**
   - **Handling:** Backend returns `401 Unauthorized`. Frontend clears localStorage token and redirects to `/join/{board_id}`.
   - **User Impact:** User sees join form again and must re-enter display name.

5. **Database Transaction Failure**
   - **Handling:** Transaction rolls back automatically. API returns `500 Internal Server Error`.
   - **User Impact:** Card rolls back to original position. Toast shows "Something went wrong, please try again".

## Testing Strategy

### Unit Testing
- **Backend:** pytest with async test client (`httpx.AsyncClient`)
  - Test each service method in isolation with mocked DB sessions
  - Test WIP limit enforcement logic
  - Test JWT creation/verification
  - Test analytics calculations with known event log data
- **Frontend:** Vitest + React Testing Library
  - Test Zustand store actions (optimistic move, rollback)
  - Test component rendering with various props
  - Test auth token helpers

### Integration Testing
- **Backend:** pytest with real PostgreSQL (test container)
  - Test card move + event log atomicity
  - Test concurrent move conflict detection
  - Test full API flows (join → create board → add columns → move cards)
  - Test WebSocket connection and message broadcast
- **Frontend:** MSW (Mock Service Worker) for API mocking
  - Test drag-and-drop flow with mocked API responses
  - Test error handling and rollback flows

### End-to-End Testing
- **Tool:** Playwright
  - Test full user journey: join board → create card → drag card → view analytics
  - Test multi-user scenario: two browser contexts, verify presence and real-time updates
  - Test WIP limit rejection in drag-and-drop
  - Test browser refresh with JWT persistence
