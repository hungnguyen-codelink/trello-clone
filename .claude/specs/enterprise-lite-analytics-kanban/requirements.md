# Requirements Document

## Introduction

Enterprise-Lite Analytics Kanban (ELAK) is a real-time collaborative Kanban board that goes beyond simple card management by tracking **Velocity** and **Lead Time** through a sophisticated event-logging system. It combines drag-and-drop task management with analytics dashboards, WIP constraints, and multi-user real-time presence — all accessible via guest access with JWT-based persistence.

## Alignment with Product Vision

This is the foundational feature of the trello-clone project. It establishes the complete product: a full-stack Kanban application with React frontend, FastAPI backend, PostgreSQL database, and Docker Compose orchestration. The analytics layer differentiates it from basic Kanban clones.

## Requirements

### Requirement 1: Board & Column Management

**User Story:** As a board owner, I want to create boards with ordered columns that have configurable WIP limits, so that my team follows lean workflow practices.

#### Acceptance Criteria

1. WHEN a user creates a board THEN the system SHALL create it with a unique ID, name, timestamp, and the creating user as owner.
2. WHEN a user adds a column to a board THEN the system SHALL assign it an `order_index` and optional `wip_limit`.
3. WHEN a user reorders columns THEN the system SHALL update `order_index` values to reflect the new order.
4. IF a column has a `wip_limit` of 0 or NULL THEN the system SHALL treat it as having no WIP constraint.

### Requirement 2: Card Management

**User Story:** As a team member, I want to create, edit, and move cards between columns, so that I can track work items through our workflow.

#### Acceptance Criteria

1. WHEN a user creates a card THEN the system SHALL store its title, description, priority (Low/Med/High), and assigned user.
2. WHEN a user moves a card to another column THEN the system SHALL update the card's `column_id` and create an `Event_Log` entry atomically within a database transaction.
3. WHEN a user moves a card to a column that has reached its `wip_limit` THEN the system SHALL reject the move with a `403 Forbidden` response.
4. WHEN a user moves a card to a column that has reached its `wip_limit` THEN the frontend SHALL reject the drop visually and display an error message without making an API call.

### Requirement 3: WIP Constraint Enforcement

**User Story:** As a team lead, I want the system to enforce Work-In-Progress limits on columns, so that my team avoids overloading any stage of the workflow.

#### Acceptance Criteria

1. WHEN a drag operation targets a column at its WIP limit THEN the UI SHALL visually indicate the column is full and prevent the drop.
2. IF a card move API request targets a column at its WIP limit THEN the backend SHALL return `403 Forbidden` with a descriptive error message.
3. WHEN a column's WIP limit is changed THEN the system SHALL NOT retroactively move existing cards but SHALL enforce the new limit on future moves.

### Requirement 4: Real-Time Multi-User Presence

**User Story:** As a team member, I want to see who else is viewing the board and what they're interacting with, so that I can coordinate work in real time.

#### Acceptance Criteria

1. WHEN a user connects to a board THEN the system SHALL broadcast their presence to all other connected users via WebSocket.
2. WHEN a user disconnects THEN the system SHALL remove them from the online users list within 5 seconds.
3. WHEN a user hovers over or selects a card THEN the system SHALL show a visual indicator (colored border or avatar) of that user on the card for all other connected users.
4. WHEN the top bar renders THEN it SHALL display avatars/names of all currently online users.

### Requirement 5: Optimistic UI with Conflict Resolution

**User Story:** As a team member, I want card moves to feel instant even on slow connections, so that the board remains responsive.

#### Acceptance Criteria

1. WHEN a user drags a card THEN the UI SHALL immediately reflect the move (optimistic update) before server confirmation.
2. IF the server rejects the move (e.g., WIP limit, concurrency conflict) THEN the UI SHALL roll back the card to its original position and display an error notification.
3. IF two users move the same card simultaneously THEN the server SHALL accept the first request and reject the second with a conflict error, and the second user's UI SHALL roll back.

### Requirement 6: Event Logging & Data Integrity

**User Story:** As a product manager, I want every card movement to be logged with full context, so that I can analyze team workflow patterns.

#### Acceptance Criteria

1. WHEN a card moves between columns THEN the system SHALL create an `Event_Log` record with `card_id`, `from_column_id`, `to_column_id`, `timestamp`, and `user_id`.
2. WHEN a card move occurs THEN the `Event_Log` insert and `Card.column_id` update SHALL execute within a single database transaction.
3. IF the transaction fails THEN neither the card move nor the event log entry SHALL be persisted.

### Requirement 7: Analytics Dashboard

**User Story:** As a product manager, I want to view a Cumulative Flow Diagram and Average Lead Time metrics, so that I can identify bottlenecks and measure team performance.

#### Acceptance Criteria

1. WHEN a user navigates to the analytics view THEN the system SHALL display a Cumulative Flow Diagram (CFD) rendered with Recharts showing card counts per column over time.
2. WHEN calculating Average Lead Time THEN the system SHALL compute the mean duration between a card's first `Event_Log` entry (entering first column) and its entry into the "Done" column.
3. IF a card has not reached the "Done" column THEN it SHALL be excluded from Average Lead Time calculations.
4. WHEN the analytics API is called THEN the system SHALL query `Event_Log` with appropriate JOINs and aggregations against PostgreSQL.

### Requirement 8: Guest Access with JWT Persistence

**User Story:** As a guest user, I want to join a board by entering a display name and have my session persist across browser refreshes, so that I don't lose my context.

#### Acceptance Criteria

1. WHEN a user navigates to `/join/[board_id]` THEN the system SHALL display a form requesting a display name.
2. WHEN a user submits their display name THEN the backend SHALL create a user record and return a JWT token.
3. WHEN a JWT is received THEN the frontend SHALL store it in `localStorage` and include it in all subsequent API and WebSocket requests.
4. WHEN a user refreshes the browser THEN the system SHALL restore their session from the stored JWT without requiring re-entry of the display name.
5. IF a JWT is expired or invalid THEN the system SHALL redirect the user to the join form.

### Requirement 9: Data Schema

**User Story:** As a developer, I want a well-defined relational schema, so that the system supports complex queries for analytics and maintains referential integrity.

#### Acceptance Criteria

1. WHEN the database is initialized THEN the system SHALL create tables for: Users (`id, username, avatar_url, color_code`), Boards (`id, name, created_at, owner_id`), Columns (`id, board_id, title, order_index, wip_limit`), Cards (`id, column_id, title, description, priority, assigned_user_id`), Event_Log (`id, card_id, from_column_id, to_column_id, timestamp, user_id`).
2. WHEN foreign key relationships are defined THEN the system SHALL enforce referential integrity (e.g., `Cards.column_id` references `Columns.id`).
3. WHEN a column is deleted THEN the system SHALL handle cascading behavior for associated cards and event logs.

## Non-Functional Requirements

### Performance
- WebSocket messages SHALL be delivered to all connected clients within 100ms under normal load.
- The analytics API SHALL return results within 2 seconds for boards with up to 10,000 event log entries.
- Drag-and-drop interactions SHALL have no perceptible lag (optimistic UI updates < 50ms).

### Security
- JWT tokens SHALL use HS256 signing with a configurable secret key.
- All API endpoints (except `/join/[board_id]`) SHALL require a valid JWT.
- SQL queries SHALL use parameterized statements to prevent injection.

### Reliability
- Database transactions for card moves SHALL be ACID-compliant.
- WebSocket reconnection SHALL be automatic with exponential backoff.
- The system SHALL handle concurrent card moves gracefully via server-side conflict detection.

### Usability
- The Kanban board SHALL support drag-and-drop via `dnd-kit` with smooth animations.
- WIP limit violations SHALL show clear, non-intrusive error messages.
- The analytics dashboard SHALL be accessible from a separate tab/route within the application.

### Deployment
- The entire application SHALL be deployable via a single `docker-compose up` command.
- Docker Compose SHALL orchestrate the React frontend, FastAPI backend, and PostgreSQL database.
- Database migrations SHALL run automatically on container startup.
