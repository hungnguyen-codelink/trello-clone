# Implementation Plan

## Task Overview
Build the ELAK system bottom-up: Docker/DB infrastructure → backend models & migrations → services → API routes → WebSocket → frontend components → analytics → integration tests. Each task is atomic (1-3 files, 15-30 min, single testable outcome).

## Steering Document Compliance
No steering documents exist yet. This task list establishes the project's foundational patterns as defined in the design document. All tasks reference greenfield status — no existing code to leverage.

## Atomic Task Requirements
**Each task must meet these criteria for optimal agent execution:**
- **File Scope**: Touches 1-3 related files maximum
- **Time Boxing**: Completable in 15-30 minutes
- **Single Purpose**: One testable outcome per task
- **Specific Files**: Must specify exact files to create/modify
- **Agent-Friendly**: Clear input/output with minimal context switching

## Task Format Guidelines
- Use checkbox format: `- [ ] Task number. Task description`
- **Specify files**: Always include exact file paths to create/modify
- **Include implementation details** as bullet points
- Reference requirements using: `_Requirements: X.Y, Z.A_`
- Reference existing code to leverage using: `_Leverage: path/to/file_`
- Focus only on coding tasks (no deployment, user testing, etc.)
- **Avoid broad terms**: No "system", "integration", "complete" in task titles

## Tasks

### Phase 1: Infrastructure & Database

- [ ] 1. Create Docker Compose configuration
  - File: `docker-compose.yml`
  - Define three services: `backend` (FastAPI), `frontend` (React/Vite), `db` (PostgreSQL 15)
  - Configure volumes, ports (backend: 8000, frontend: 5173, db: 5432), environment variables
  - Add health checks for db service
  - Purpose: Enable single-command deployment via `docker-compose up`
  - _Leverage: none (greenfield)_
  - _Requirements: NFR-Deployment_

- [ ] 2. Create backend Dockerfile and requirements.txt
  - Files: `backend/Dockerfile`, `backend/requirements.txt`
  - Dockerfile: Python 3.11-slim, install deps, copy app, run uvicorn
  - requirements.txt: fastapi, uvicorn[standard], sqlalchemy[asyncio], asyncpg, alembic, python-jose[cryptography], pydantic-settings, httpx, pytest, pytest-asyncio
  - Purpose: Containerize the backend application
  - _Leverage: none (greenfield)_
  - _Requirements: NFR-Deployment_

- [ ] 3. Create frontend Dockerfile and package.json
  - Files: `frontend/Dockerfile`, `frontend/package.json`
  - Dockerfile: Node 20-slim, install deps, run dev server
  - package.json: react, react-dom, react-router-dom, @dnd-kit/core, @dnd-kit/sortable, recharts, zustand, axios, typescript, tailwindcss, postcss, autoprefixer, vite, @vitejs/plugin-react
  - Purpose: Containerize the frontend application with all dependencies declared
  - _Leverage: none (greenfield)_
  - _Requirements: NFR-Deployment_

- [ ] 4. Create frontend config files
  - Files: `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/index.html`
  - tsconfig.json: strict mode, JSX, path aliases
  - vite.config.ts: React plugin, proxy to backend API on port 8000
  - tailwind.config.js: content paths for src/**/*.tsx
  - postcss.config.js: tailwindcss + autoprefixer plugins
  - index.html: root div mount point
  - Purpose: Frontend toolchain configuration
  - _Leverage: frontend/package.json (task 3)_
  - _Requirements: NFR-Deployment_

- [ ] 5. Create FastAPI app entry point and config
  - Files: `backend/app/main.py`, `backend/app/config.py`, `backend/app/__init__.py`
  - main.py: FastAPI app with CORS middleware, health endpoint, router mounting stubs
  - config.py: Pydantic BaseSettings for DATABASE_URL, JWT_SECRET, JWT_EXPIRY_HOURS (default 24)
  - Purpose: Establish backend application skeleton
  - _Leverage: none (greenfield)_
  - _Requirements: NFR-Deployment, NFR-Security_

- [ ] 6. Create SQLAlchemy database connection module
  - Files: `backend/app/database.py`
  - Async engine with asyncpg, async session factory, Base declarative model
  - Dependency function `get_db()` yielding async sessions
  - Purpose: Database connectivity layer for all models and services
  - _Leverage: backend/app/config.py (task 5)_
  - _Requirements: 9_

- [ ] 7. Create Alembic migration setup
  - Files: `backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/__init__.py`
  - Configure async Alembic with SQLAlchemy metadata auto-detection
  - Add migration run command to Docker entrypoint (modify `backend/Dockerfile` entrypoint to run `alembic upgrade head` before uvicorn)
  - Purpose: Enable database schema migrations on startup
  - _Leverage: backend/app/database.py (task 6)_
  - _Requirements: 9, NFR-Deployment_

### Phase 2: Backend Models & Schemas

- [ ] 8. Create User model, schemas, and model package init
  - Files: `backend/app/models/__init__.py`, `backend/app/models/user.py`, `backend/app/schemas/__init__.py`, `backend/app/schemas/user.py`
  - Model: id (SERIAL PK), username (VARCHAR 100), avatar_url (VARCHAR 500, nullable), color_code (VARCHAR 7, default '#3B82F6'), created_at (TIMESTAMP)
  - Schemas: UserCreate (username: str), UserResponse (id, username, avatar_url, color_code)
  - `__init__.py` files import all models/schemas for Alembic auto-detection
  - Purpose: User entity definition with package initialization
  - _Leverage: backend/app/database.py (task 6)_
  - _Requirements: 9_

- [ ] 9. Create Board SQLAlchemy model and Pydantic schemas
  - Files: `backend/app/models/board.py`, `backend/app/schemas/board.py`
  - Model: id, name (VARCHAR 200), created_at, owner_id (FK users.id ON DELETE CASCADE)
  - Schemas: BoardCreate (name: str), BoardResponse (id, name, created_at, owner_id, columns list)
  - Relationship: owner (User), columns (list, order_by order_index)
  - Purpose: Board entity definition
  - _Leverage: backend/app/models/user.py (task 8)_
  - _Requirements: 9, 1_

- [ ] 10. Create Column SQLAlchemy model and Pydantic schemas
  - Files: `backend/app/models/column.py`, `backend/app/schemas/column.py`
  - Model: id, board_id (FK boards.id CASCADE), title (VARCHAR 200), order_index (INTEGER), wip_limit (INTEGER, nullable — NULL or 0 means no limit)
  - Schemas: ColumnCreate (title, order_index, wip_limit optional), ColumnUpdate (title, wip_limit), ColumnResponse (with cards list)
  - Unique constraint: (board_id, order_index)
  - Purpose: Column entity with WIP limit support
  - _Leverage: backend/app/models/board.py (task 9)_
  - _Requirements: 9, 1, 3_

- [ ] 11. Create Card SQLAlchemy model and Pydantic schemas
  - Files: `backend/app/models/card.py`, `backend/app/schemas/card.py`
  - Model: id, column_id (FK columns.id CASCADE), title (VARCHAR 500), description (TEXT, nullable), priority (VARCHAR 4, CHECK IN ('Low','Med','High'), default 'Med'), assigned_user_id (FK users.id SET NULL, nullable), created_at, updated_at
  - Schemas: CardCreate, CardUpdate, CardResponse, CardMoveRequest (to_column_id: int)
  - Purpose: Card entity definition
  - _Leverage: backend/app/models/column.py (task 10)_
  - _Requirements: 9, 2_

- [ ] 12. Create EventLog SQLAlchemy model and Pydantic schemas
  - Files: `backend/app/models/event_log.py`, `backend/app/schemas/event_log.py`
  - Model: id, card_id (FK cards.id CASCADE), from_column_id (FK columns.id SET NULL, nullable), to_column_id (FK columns.id SET NULL, nullable), timestamp (TIMESTAMP, default now), user_id (FK users.id SET NULL)
  - Indexes: (card_id, timestamp), (to_column_id, timestamp)
  - Schemas: EventLogResponse
  - Update `backend/app/models/__init__.py` to import EventLog
  - Purpose: Event log for analytics
  - _Leverage: backend/app/models/card.py (task 11)_
  - _Requirements: 9, 6_

- [ ] 13. Generate initial Alembic migration
  - File: `backend/alembic/versions/001_initial_schema.py`
  - Write the migration file manually (do not run CLI) based on all 5 models: users, boards, columns, cards, event_log
  - Include all constraints, indexes, foreign keys, and CHECK constraints
  - Purpose: Database schema creation script
  - _Leverage: backend/app/models/ (tasks 8-12)_
  - _Requirements: 9_

### Phase 3: Backend Services

- [ ] 14. Create auth service with JWT logic
  - Files: `backend/app/services/__init__.py`, `backend/app/services/auth_service.py`
  - Functions: `create_token(user_id: int, username: str) -> str`, `verify_token(token: str) -> dict`
  - JWT: HS256, expiry from config.JWT_EXPIRY_HOURS
  - Purpose: JWT token creation and verification
  - _Leverage: backend/app/config.py (task 5)_
  - _Requirements: 8, NFR-Security_

- [ ] 15. Create auth middleware (FastAPI dependency)
  - Files: `backend/app/middleware/__init__.py`, `backend/app/middleware/auth.py`
  - FastAPI dependency: `get_current_user(token: str = Header(...), db: AsyncSession = Depends(get_db)) -> User`
  - Extract token from Authorization header, verify via auth_service, fetch user from DB
  - Raise HTTPException(401) for invalid/expired tokens
  - Purpose: Auth dependency for protected routes
  - _Leverage: backend/app/services/auth_service.py (task 14)_
  - _Requirements: 8, NFR-Security_

- [ ] 16. Create board service
  - Files: `backend/app/services/board_service.py`
  - Functions: `create_board(db, name, owner_id)`, `get_board(db, board_id)` (eager-load columns+cards), `create_column(db, board_id, title, order_index, wip_limit)`, `reorder_columns(db, board_id, column_order: list[int])`
  - Purpose: Board and column CRUD operations
  - _Leverage: backend/app/models/board.py, backend/app/models/column.py (tasks 9-10)_
  - _Requirements: 1_

- [ ] 17. Create card service with transactional move logic
  - Files: `backend/app/services/card_service.py`
  - Functions: `create_card(db, column_id, title, ...)`, `update_card(db, card_id, updates)`, `move_card(db, card_id, to_column_id, user_id)`
  - `move_card`: SELECT FOR UPDATE on card row, check target column WIP limit (NULL/0 = no limit), update column_id + updated_at, INSERT event_log — all in one transaction
  - Raise HTTPException(403) for WIP violation, HTTPException(409) for concurrent conflict
  - Purpose: Card operations with data integrity
  - _Leverage: backend/app/models/card.py, backend/app/models/event_log.py (tasks 11-12)_
  - _Requirements: 2, 3, 5, 6_

- [ ] 18. Create analytics service
  - Files: `backend/app/services/analytics_service.py`
  - Functions: `get_cumulative_flow(db, board_id, start_date, end_date) -> list[dict]`, `get_average_lead_time(db, board_id) -> float`
  - CFD: Query event_log grouped by date and to_column_id, compute running card counts per column per day
  - Lead time: Mean duration between first event_log entry and last event to final column (by order_index), excluding cards not yet in final column
  - Purpose: Analytics computations from event log
  - _Leverage: backend/app/models/event_log.py (task 12)_
  - _Requirements: 7_

### Phase 4: Backend API Routes

- [ ] 19. Create auth router (join endpoint)
  - Files: `backend/app/routers/__init__.py`, `backend/app/routers/auth.py`
  - POST `/api/join/{board_id}`: Accept `{username: str}`, create user record, return `{token: str, user: UserResponse}`
  - No auth required on this endpoint
  - Purpose: Guest access entry point
  - _Leverage: backend/app/services/auth_service.py (task 14)_
  - _Requirements: 8_

- [ ] 20. Create boards router
  - Files: `backend/app/routers/boards.py`
  - POST `/api/boards`: Create board (auth required)
  - GET `/api/boards/{board_id}`: Get board with columns and cards (auth required)
  - POST `/api/boards/{board_id}/columns`: Add column (auth required)
  - PUT `/api/boards/{board_id}/columns/reorder`: Reorder columns (auth required)
  - PUT `/api/columns/{column_id}`: Update column title/wip_limit (auth required), non-retroactive WIP enforcement
  - Purpose: Board and column management endpoints
  - _Leverage: backend/app/services/board_service.py, backend/app/middleware/auth.py (tasks 15-16)_
  - _Requirements: 1, 3_

- [ ] 21. Create cards router
  - Files: `backend/app/routers/cards.py`
  - POST `/api/columns/{column_id}/cards`: Create card (auth required)
  - PATCH `/api/cards/{card_id}`: Update card (auth required)
  - PATCH `/api/cards/{card_id}/move`: Move card with body `{to_column_id: int}` (auth required)
  - Purpose: Card CRUD and move endpoints
  - _Leverage: backend/app/services/card_service.py, backend/app/middleware/auth.py (tasks 15, 17)_
  - _Requirements: 2, 3, 5, 6_

- [ ] 22. Create analytics router
  - Files: `backend/app/routers/analytics.py`
  - GET `/api/boards/{board_id}/analytics/cfd?start_date=&end_date=`: CFD data
  - GET `/api/boards/{board_id}/analytics/lead-time`: Average lead time
  - Purpose: Analytics data endpoints
  - _Leverage: backend/app/services/analytics_service.py (task 18)_
  - _Requirements: 7_

- [ ] 23. Mount all routers in main.py and add error handlers
  - File: `backend/app/main.py` (modify)
  - Import and include auth, boards, cards, analytics routers
  - Add global exception handlers for 403, 409, 401
  - Purpose: Wire up all API routes
  - _Leverage: backend/app/routers/ (tasks 19-22)_
  - _Requirements: 1, 2, 3, 7, 8_

### Phase 5: WebSocket

- [ ] 24. Create WebSocket connection manager
  - Files: `backend/app/websocket/__init__.py`, `backend/app/websocket/manager.py`
  - Class `ConnectionManager`: dict of board_id → set of (user_id, WebSocket)
  - Methods: `connect(board_id, user_id, ws)`, `disconnect(board_id, user_id)`, `broadcast(board_id, message, exclude_user=None)`, `get_online_users(board_id) -> list`
  - Module-level singleton instance: `manager = ConnectionManager()`
  - Purpose: Manage real-time connections per board
  - _Leverage: none (greenfield)_
  - _Requirements: 4_

- [ ] 25. Create WebSocket endpoint and message handlers
  - Files: `backend/app/websocket/handlers.py`, `backend/app/main.py` (modify)
  - WebSocket route at `/ws/{board_id}?token={jwt}`
  - On connect: verify JWT via auth_service, add to manager, broadcast `user_joined`
  - On disconnect: remove from manager, broadcast `user_left` (within 5s timeout)
  - Handle incoming messages: `card_hover` → broadcast to others, `card_unhover` → broadcast to others
  - Purpose: Real-time presence and hover indicators
  - _Leverage: backend/app/websocket/manager.py, backend/app/services/auth_service.py (tasks 14, 24)_
  - _Requirements: 4_

- [ ] 26. Add WebSocket broadcasts to card and board routers
  - Files: `backend/app/routers/cards.py` (modify), `backend/app/routers/boards.py` (modify)
  - After successful card move: broadcast `card_moved` via WebSocket manager
  - After card create: broadcast `card_created`
  - After card update: broadcast `card_updated`
  - After column create/update: broadcast `board_updated`
  - Purpose: Real-time board updates for all connected users
  - _Leverage: backend/app/websocket/manager.py (task 24)_
  - _Requirements: 4, 5_

### Phase 6: Backend Tests

- [ ] 27. Create test configuration and fixtures
  - Files: `backend/tests/__init__.py`, `backend/tests/conftest.py`
  - Async test fixtures: test database (SQLite async or test PostgreSQL), test client (httpx.AsyncClient), test user with JWT
  - Override get_db dependency for test database
  - Fixture to create a board with columns for card tests
  - Purpose: Test infrastructure
  - _Leverage: backend/app/database.py, backend/app/services/auth_service.py (tasks 6, 14)_
  - _Requirements: NFR-Reliability_

- [ ] 28. Write auth API tests
  - File: `backend/tests/test_auth.py`
  - Test POST `/api/join/{board_id}` creates user and returns JWT
  - Test JWT token is valid and contains correct claims
  - Test protected endpoint returns 401 without token
  - Test protected endpoint returns 401 with expired token
  - Purpose: Verify auth flow
  - _Leverage: backend/tests/conftest.py (task 27)_
  - _Requirements: 8_

- [ ] 29. Write board and column API tests
  - File: `backend/tests/test_boards.py`
  - Test board CRUD (create, get with columns+cards)
  - Test column creation with WIP limit
  - Test column reordering
  - Test column WIP limit update (non-retroactive)
  - Purpose: Verify board management
  - _Leverage: backend/tests/conftest.py (task 27)_
  - _Requirements: 1, 3_

- [ ] 30. Write card API tests including WIP and concurrency
  - File: `backend/tests/test_cards.py`
  - Test card create, update, move (happy path)
  - Test move to column at WIP limit returns 403
  - Test move to column with WIP limit NULL/0 succeeds (no limit)
  - Test concurrent move of same card returns 409 for second request
  - Test event_log is created atomically with card move
  - Test event_log NOT created when move fails
  - Purpose: Verify card operations and constraints
  - _Leverage: backend/tests/conftest.py (task 27)_
  - _Requirements: 2, 3, 5, 6_

- [ ] 31. Write analytics API tests
  - File: `backend/tests/test_analytics.py`
  - Seed event_log data with known timestamps, test CFD response format and values
  - Test lead time calculation with known data (cards that reached final column)
  - Test exclusion of incomplete cards from lead time
  - Test CFD with date range filters
  - Purpose: Verify analytics calculations
  - _Leverage: backend/tests/conftest.py (task 27)_
  - _Requirements: 7_

- [ ] 32. Write WebSocket tests
  - File: `backend/tests/test_websocket.py`
  - Test WebSocket connection with valid JWT
  - Test WebSocket rejection with invalid JWT
  - Test user_joined broadcast on connect
  - Test user_left broadcast on disconnect
  - Test card_hover/card_unhover message relay
  - Purpose: Verify real-time communication
  - _Leverage: backend/tests/conftest.py (task 27)_
  - _Requirements: 4_

### Phase 7: Frontend Foundation

- [ ] 33. Create React app entry point and routing
  - Files: `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`
  - main.tsx: ReactDOM.createRoot, render App
  - App.tsx: React Router with routes: `/join/:boardId`, `/board/:boardId`, `/board/:boardId/analytics`
  - index.css: Tailwind directives (@tailwind base/components/utilities)
  - Purpose: Frontend application skeleton with routing
  - _Leverage: frontend/index.html (task 4)_
  - _Requirements: 7, 8_

- [ ] 34. Create TypeScript type definitions
  - File: `frontend/src/types/index.ts`
  - Types: User, Board, Column (with wipLimit), Card (with priority union type), EventLog, CardMoveRequest, UserPresence
  - WebSocketMessage: discriminated union type for all message types (user_joined, user_left, card_moved, card_hover, card_unhover, card_created, card_updated, board_updated)
  - Purpose: Type safety for all data structures
  - _Leverage: none (greenfield, mirrors backend schemas)_
  - _Requirements: 9_

- [ ] 35. Create API client with JWT interceptor
  - Files: `frontend/src/api/client.ts`, `frontend/src/utils/auth.ts`
  - client.ts: Axios instance with baseURL `/api`, request interceptor to attach JWT from localStorage as Authorization Bearer header
  - auth.ts: getToken, setToken, removeToken, isTokenValid (decode JWT and check exp) helpers
  - Response interceptor: on 401, call removeToken and redirect to `/join/:boardId`
  - Purpose: HTTP client with auth
  - _Leverage: none (greenfield)_
  - _Requirements: 8, NFR-Security_

- [ ] 36. Create board and card API modules
  - Files: `frontend/src/api/boards.ts`, `frontend/src/api/cards.ts`, `frontend/src/api/analytics.ts`
  - boards.ts: fetchBoard, createBoard, createColumn, reorderColumns, updateColumn
  - cards.ts: createCard, updateCard, moveCard
  - analytics.ts: fetchCFD(boardId, startDate, endDate), fetchLeadTime(boardId)
  - Purpose: Typed API functions for all endpoints
  - _Leverage: frontend/src/api/client.ts (task 35)_
  - _Requirements: 1, 2, 7_

### Phase 8: Frontend State & Hooks

- [ ] 37. Create Zustand board store with optimistic updates
  - File: `frontend/src/store/boardStore.ts`
  - State: board, columns, cards (keyed by column), isLoading, error, previousState (for rollback)
  - Actions: fetchBoard, moveCardOptimistic (snapshot → local move → API call → on error: restore snapshot + set error), rollbackMove, updateFromServer, addCard, updateCard
  - Purpose: Client-side state with optimistic UI
  - _Leverage: frontend/src/api/cards.ts (task 36)_
  - _Requirements: 2, 5_

- [ ] 38. Create Zustand presence store
  - File: `frontend/src/store/presenceStore.ts`
  - State: onlineUsers (Map<number, User>), hoveredCards (Map<number, User>)
  - Actions: addUser, removeUser, setCardHover, clearCardHover, clearAll
  - Purpose: Track real-time user presence
  - _Leverage: frontend/src/types/index.ts (task 34)_
  - _Requirements: 4_

- [ ] 39. Create useWebSocket hook
  - File: `frontend/src/hooks/useWebSocket.ts`
  - Connect to `ws://{host}/ws/{boardId}?token={jwt}` on mount
  - Route incoming messages to board store (card_moved, card_created, card_updated) and presence store (user_joined, user_left, card_hover, card_unhover)
  - Reconnect with exponential backoff (1s, 2s, 4s, max 30s) on disconnect
  - Cleanup: close connection on unmount
  - Expose: isConnected, sendMessage(type, payload)
  - Purpose: WebSocket lifecycle management
  - _Leverage: frontend/src/store/boardStore.ts, frontend/src/store/presenceStore.ts (tasks 37-38)_
  - _Requirements: 4, 5, NFR-Reliability_

- [ ] 40. Create useAuth hook
  - File: `frontend/src/hooks/useAuth.ts`
  - Check localStorage for valid token on mount
  - Provide: token, user (decoded from JWT), isAuthenticated, join(boardId, username) function
  - If token expired: clear and set isAuthenticated=false
  - Purpose: Auth state management
  - _Leverage: frontend/src/utils/auth.ts, frontend/src/api/client.ts (task 35)_
  - _Requirements: 8_

- [ ] 41. Create useBoard hook
  - File: `frontend/src/hooks/useBoard.ts`
  - Combine board store fetch + WebSocket connection setup
  - Provide: board, columns, cards, isLoading, error, isConnected
  - Auto-fetch board data on mount, establish WebSocket
  - Purpose: Composable hook for board data + real-time
  - _Leverage: frontend/src/store/boardStore.ts, frontend/src/hooks/useWebSocket.ts (tasks 37, 39)_
  - _Requirements: 1, 4_

### Phase 9: Frontend Components — Board

- [ ] 42. Create Layout component
  - File: `frontend/src/components/common/Layout.tsx`
  - Top bar with board name, slot for online users, link to analytics view
  - Main content area with children prop
  - Tailwind styling: fixed top bar, scrollable content
  - Purpose: App shell
  - _Leverage: none (greenfield)_
  - _Requirements: NFR-Usability_

- [ ] 43. Create ErrorToast component
  - File: `frontend/src/components/common/ErrorToast.tsx`
  - Auto-dismissing toast (3s) for error messages
  - Subscribe to board store error state
  - Messages for WIP violations ("Column is at capacity") and conflicts ("Card was moved by another user")
  - Purpose: Error feedback for optimistic UI rollbacks
  - _Leverage: frontend/src/store/boardStore.ts (task 37)_
  - _Requirements: 3, 5, NFR-Usability_

- [ ] 44. Create JoinForm component
  - File: `frontend/src/components/Auth/JoinForm.tsx`
  - Form with display name input and submit button
  - On submit: call POST `/api/join/{boardId}`, store JWT via useAuth hook
  - On success: redirect to `/board/{boardId}`
  - Validation: require non-empty display name
  - Purpose: Guest access entry point
  - _Leverage: frontend/src/hooks/useAuth.ts (task 40)_
  - _Requirements: 8_

- [ ] 45. Create Board component with dnd-kit DndContext
  - File: `frontend/src/components/Board/Board.tsx`
  - DndContext from @dnd-kit/core wrapping horizontal column layout
  - onDragEnd handler: check target column WIP limit before drop, if at limit → show error toast and reject, else → call moveCardOptimistic
  - Render Column components for each column from board store
  - Purpose: Main Kanban board with drag-and-drop
  - _Leverage: frontend/src/store/boardStore.ts (task 37)_
  - _Requirements: 2, 3, 5_

- [ ] 46. Create Column component with WipIndicator
  - Files: `frontend/src/components/Board/Column.tsx`, `frontend/src/components/Board/WipIndicator.tsx`
  - Column: useDroppable from dnd-kit, renders card list, shows title header
  - WipIndicator: inline badge showing "3/5" (current/limit), red background when at limit, hidden when no WIP limit
  - Purpose: Column display with WIP constraint visualization
  - _Leverage: frontend/src/types/index.ts (task 34)_
  - _Requirements: 1, 3_

- [ ] 47. Create Card component with hover indicator
  - File: `frontend/src/components/Board/Card.tsx`
  - useDraggable from dnd-kit for drag handle
  - Display: title, priority badge (Low=blue, Med=yellow, High=red), assigned user avatar
  - Colored border when another user is hovering (read from presence store)
  - onMouseEnter: send card_hover via WebSocket, onMouseLeave: send card_unhover
  - Purpose: Interactive card with presence awareness
  - _Leverage: frontend/src/store/presenceStore.ts, frontend/src/hooks/useWebSocket.ts (tasks 38-39)_
  - _Requirements: 2, 4_

### Phase 10: Frontend Components — Presence & Analytics

- [ ] 48. Create OnlineUsers component
  - File: `frontend/src/components/Presence/OnlineUsers.tsx`
  - Row of avatar circles with user color_code as border
  - Show username on hover (tooltip)
  - Read from presence store onlineUsers
  - Purpose: "Who is online" indicator in top bar
  - _Leverage: frontend/src/store/presenceStore.ts (task 38)_
  - _Requirements: 4_

- [ ] 49. Create CardHoverIndicator component
  - File: `frontend/src/components/Presence/CardHoverIndicator.tsx`
  - Small avatar badge positioned at top-right corner of card
  - Shows color_code circle with first letter of username
  - Only visible when another user is hovering
  - Purpose: Per-card hover presence indicator
  - _Leverage: frontend/src/store/presenceStore.ts (task 38)_
  - _Requirements: 4_

- [ ] 50. Create AnalyticsDashboard component
  - File: `frontend/src/components/Analytics/AnalyticsDashboard.tsx`
  - Page layout with date range picker (start/end date inputs), CFD chart section, lead time section
  - Fetch data from analytics API on mount and on date range change
  - Loading and empty states
  - Purpose: Analytics view container
  - _Leverage: frontend/src/api/analytics.ts (task 36)_
  - _Requirements: 7_

- [ ] 51. Create CumulativeFlowDiagram component with Recharts
  - File: `frontend/src/components/Analytics/CumulativeFlowDiagram.tsx`
  - Recharts AreaChart with stacked areas, one per column
  - X-axis: dates, Y-axis: card count
  - Color-coded by column, Tooltip with exact values per column
  - Props: data (from parent), columns (for labels and colors)
  - Purpose: CFD visualization
  - _Leverage: none (greenfield Recharts usage)_
  - _Requirements: 7_

- [ ] 52. Create LeadTimeDisplay component
  - File: `frontend/src/components/Analytics/LeadTimeDisplay.tsx`
  - Display average lead time in human-readable format (e.g., "2.5 days" or "18.3 hours")
  - Show "No data" when no completed cards exist
  - Props: leadTimeHours (number | null)
  - Purpose: Lead time metric display
  - _Leverage: none (greenfield)_
  - _Requirements: 7_

### Phase 11: Integration & Polish

- [ ] 53. Wire presence components into Board and Layout
  - Files: `frontend/src/components/Board/Board.tsx` (modify), `frontend/src/components/common/Layout.tsx` (modify)
  - Import and render OnlineUsers in Layout top bar
  - Pass hoveredBy prop from presence store to Card components
  - Import and render CardHoverIndicator inside Card
  - Purpose: Connect presence system to UI
  - _Leverage: frontend/src/components/Presence/OnlineUsers.tsx, frontend/src/components/Presence/CardHoverIndicator.tsx (tasks 48-49)_
  - _Requirements: 4_

- [ ] 54. Add responsive Tailwind styles to board components
  - Files: `frontend/src/components/Board/Board.tsx` (modify), `frontend/src/components/Board/Column.tsx` (modify), `frontend/src/components/Board/Card.tsx` (modify)
  - Board: horizontal flex with overflow-x-auto, min-h-screen
  - Column: min-w-[300px], bg-gray-100 rounded, flex-shrink-0
  - Card: bg-white rounded shadow, hover:shadow-md transition
  - Responsive: columns stack vertically on screens < 768px
  - Priority badge colors: Low=#3B82F6, Med=#F59E0B, High=#EF4444
  - Purpose: Styled board layout
  - _Leverage: frontend/tailwind.config.js (task 4)_
  - _Requirements: NFR-Usability_

- [ ] 55. Write frontend unit tests for board store
  - File: `frontend/src/store/__tests__/boardStore.test.ts`
  - Test fetchBoard populates state
  - Test moveCardOptimistic moves card locally
  - Test rollbackMove restores previous state
  - Test updateFromServer merges server data
  - Purpose: Verify optimistic update logic
  - _Leverage: frontend/src/store/boardStore.ts (task 37)_
  - _Requirements: 5_

- [ ] 56. Write frontend unit tests for presence store
  - File: `frontend/src/store/__tests__/presenceStore.test.ts`
  - Test addUser/removeUser updates onlineUsers
  - Test setCardHover/clearCardHover updates hoveredCards
  - Test clearAll resets state
  - Purpose: Verify presence state management
  - _Leverage: frontend/src/store/presenceStore.ts (task 38)_
  - _Requirements: 4_

- [ ] 57. Write end-to-end smoke test with Playwright
  - Files: `frontend/e2e/kanban.spec.ts`, `frontend/playwright.config.ts`
  - Prerequisites: full stack running via docker-compose
  - Test 1: Navigate to `/join/{boardId}`, enter name, submit → redirected to board
  - Test 2: Create a card, drag to another column, verify card appears in new column
  - Test 3: Refresh browser, verify session persists (no redirect to join form)
  - Purpose: Full-stack integration verification
  - _Leverage: docker-compose.yml (task 1)_
  - _Requirements: 2, 5, 8_
