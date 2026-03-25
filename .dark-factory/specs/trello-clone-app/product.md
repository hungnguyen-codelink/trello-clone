# Product Spec: trello-clone-app

## Overview

A real-time, collaborative project management web application inspired by Trello. Users can register, log in, and manage tasks across boards and lists using a drag-and-drop Kanban interface. Multiple users can collaborate on the same board simultaneously, with live progress tracking so everyone sees updates instantly — no page refresh required.

---

## Goals

- Provide a simple, intuitive Kanban-style board for task management.
- Enable multi-user collaboration with real-time synchronization on shared boards.
- Track and visualize progress (e.g., cards completed vs. total) per board and per list.
- Secure per-user data with authentication and authorization.

## Non-Goals

- Mobile native apps (web-responsive only for v1).
- Advanced automation / Power-Ups (Trello-style integrations) in v1.
- Offline support in v1.
- File/attachment uploads in v1.

---

## Users & Roles

| Role | Description |
|---|---|
| **Guest** | Unauthenticated visitor. Can only view the landing/login page. |
| **Member** | Authenticated user. Can create boards, invite others, and manage cards they have access to. |
| **Board Admin** | Member who created a board or was promoted. Can manage board settings, members, and delete the board. |

---

## Core Features

### 1. Authentication

**1.1 Registration**

> As a guest, I want to create an account so that I can start using the app.

**Acceptance Criteria:**
- **Given** I am on the registration page,
  **When** I submit a valid email, username, and password (min 8 chars),
  **Then** my account is created and I am redirected to my dashboard.
- **Given** I submit an email that is already registered,
  **When** I submit the form,
  **Then** I see an inline error: *"An account with this email already exists."*
- **Given** I submit a password shorter than 8 characters,
  **When** I submit the form,
  **Then** I see an inline error: *"Password must be at least 8 characters."*

---

**1.2 Login**

> As a registered user, I want to log in so that I can access my boards.

**Acceptance Criteria:**
- **Given** I provide correct credentials,
  **When** I submit the login form,
  **Then** I am authenticated and redirected to my dashboard.
- **Given** I provide incorrect credentials,
  **When** I submit the login form,
  **Then** I see: *"Invalid email or password."* (no specific field hint for security).
- **Given** I am authenticated,
  **When** I close and reopen the browser tab,
  **Then** I remain logged in (session persisted via secure cookie / JWT refresh token).

---

**1.3 Logout**

> As a logged-in user, I want to log out so that my session is ended securely.

**Acceptance Criteria:**
- **Given** I click "Log out",
  **When** the action completes,
  **Then** my session is invalidated and I am redirected to the login page.

---

### 2. Dashboard

> As a member, I want a dashboard that shows all my boards so that I can quickly navigate to any project.

**Acceptance Criteria:**
- **Given** I am logged in,
  **When** I visit the dashboard,
  **Then** I see all boards I own or have been added to, displayed as cards with the board name and color/cover.
- **Given** I have no boards,
  **When** I visit the dashboard,
  **Then** I see an empty state with a "Create your first board" call-to-action.
- **Given** I am on the dashboard,
  **When** I click "+ New Board",
  **Then** a modal opens to create a new board.

---

### 3. Boards

**3.1 Create a Board**

> As a member, I want to create a board so that I can organize a project.

**Acceptance Criteria:**
- **Given** I open the "Create Board" modal,
  **When** I enter a board name (required, max 100 chars) and optionally pick a background color,
  **Then** the board is created and I am taken to the new board view.
- **Given** I leave the board name blank,
  **When** I submit,
  **Then** I see: *"Board name is required."*

---

**3.2 View a Board**

> As a member, I want to open a board and see all its lists and cards.

**Acceptance Criteria:**
- **Given** I navigate to a board I have access to,
  **When** the page loads,
  **Then** I see all lists in their saved order, each containing their cards in saved order.
- **Given** another user adds a card or moves a list while I have the board open,
  **When** the change is made,
  **Then** my board updates in real time without a page refresh.

---

**3.3 Invite Members to a Board**

> As a Board Admin, I want to invite other users to my board so that we can collaborate.

**Acceptance Criteria:**
- **Given** I open board settings and enter a registered user's email,
  **When** I click "Invite",
  **Then** that user is added as a Member of the board and can immediately access it.
- **Given** I enter an email that is not registered,
  **When** I click "Invite",
  **Then** I see: *"No account found with that email."*

---

**3.4 Delete a Board**

> As a Board Admin, I want to delete a board so that I can remove projects I no longer need.

**Acceptance Criteria:**
- **Given** I am a Board Admin and I click "Delete Board",
  **When** I confirm the deletion in the confirmation dialog,
  **Then** the board and all its lists and cards are permanently deleted and I am redirected to the dashboard.

---

### 4. Lists

**4.1 Create a List**

> As a member, I want to add lists to a board so that I can categorize my work (e.g., To Do, In Progress, Done).

**Acceptance Criteria:**
- **Given** I am on a board,
  **When** I click "+ Add a list", type a list name, and confirm,
  **Then** the new list appears at the rightmost position on the board.
- **Given** I leave the list name blank,
  **When** I submit,
  **Then** the list is not created.

---

**4.2 Rename a List**

> As a member, I want to rename a list so that I can update its purpose.

**Acceptance Criteria:**
- **Given** I click on a list's title,
  **When** I edit the text and press Enter or click away,
  **Then** the new name is saved and visible to all board members in real time.

---

**4.3 Reorder Lists**

> As a member, I want to drag lists left or right so that I can reorganize my workflow.

**Acceptance Criteria:**
- **Given** I drag a list to a new horizontal position,
  **When** I release it,
  **Then** the list snaps to its new position and the order is persisted for all users.

---

**4.4 Delete a List**

> As a member, I want to delete a list so that I can remove columns I no longer need.

**Acceptance Criteria:**
- **Given** I open a list's menu and click "Delete List",
  **When** I confirm,
  **Then** the list and all its cards are removed from the board for all users in real time.

---

### 5. Cards

**5.1 Create a Card**

> As a member, I want to add cards to a list so that I can track individual tasks.

**Acceptance Criteria:**
- **Given** I click "+ Add a card" in a list,
  **When** I type a card title and press Enter,
  **Then** the card is added at the bottom of that list and is immediately visible to all board members.

---

**5.2 Edit a Card**

> As a member, I want to edit a card's details so that I can provide more context for a task.

**Acceptance Criteria:**
- **Given** I click on a card,
  **When** the card detail modal opens,
  **Then** I can edit: title, description (rich text / markdown), due date, and labels.
- **Given** I save changes,
  **When** the modal closes,
  **Then** updated details are reflected on the board card for all members in real time.

---

**5.3 Move Cards (Drag & Drop)**

> As a member, I want to drag cards between lists so that I can update the status of a task.

**Acceptance Criteria:**
- **Given** I drag a card from one list to another,
  **When** I drop it,
  **Then** the card appears in its new list at the correct position, and the move is reflected for all users in real time.
- **Given** I drag a card to a different position within the same list,
  **When** I drop it,
  **Then** the order is updated and persisted.

---

**5.4 Assign Members to a Card**

> As a member, I want to assign board members to a card so that responsibility is clear.

**Acceptance Criteria:**
- **Given** I open a card detail and click "Members",
  **When** I select a board member from the dropdown,
  **Then** their avatar appears on the card and they are notified (in-app badge on the dashboard).

---

**5.5 Delete a Card**

> As a member, I want to delete a card so that I can remove tasks that are no longer relevant.

**Acceptance Criteria:**
- **Given** I open a card detail and click "Delete",
  **When** I confirm,
  **Then** the card is permanently removed from the list for all users in real time.

---

### 6. Real-Time Collaboration & Presence

> As a member, I want to see who else is viewing the same board and watch their changes happen live so that we can work together without confusion.

**Acceptance Criteria:**
- **Given** two or more users have the same board open,
  **When** any user creates, moves, edits, or deletes a list or card,
  **Then** all other users see the change within ≤1 second, without refreshing.
- **Given** User A and User B are on the same board,
  **When** User B joins,
  **Then** User A sees User B's avatar in the board's "Active Users" indicator (top-right of the board).
- **Given** User B closes the board or logs out,
  **When** their session ends,
  **Then** their avatar is removed from the "Active Users" indicator within ≤5 seconds.
- **Given** User A is dragging a card,
  **When** User B watches the board,
  **Then** User B sees a visual indicator (highlighted card border + User A's avatar) showing User A is interacting with that card.

---

### 7. Progress Tracking

> As a member, I want to see progress metrics on the board so that I can understand how much work is done versus remaining.

**Acceptance Criteria:**
- **Given** I am viewing a board,
  **When** the board loads or is updated,
  **Then** I see a **board-level progress bar** showing `(cards in "Done" list / total cards) × 100%`. The "Done" list is the rightmost list by default, but any list can be marked as "Done" by a Board Admin.
- **Given** I am viewing a list,
  **When** cards are added or moved,
  **Then** each list shows a card count badge (e.g., `3 cards`).
- **Given** a card has a due date,
  **When** the due date is within 24 hours and the card is not in the "Done" list,
  **Then** the card displays an orange **"Due Soon"** badge.
- **Given** a card's due date has passed and the card is not in the "Done" list,
  **When** the board renders,
  **Then** the card displays a red **"Overdue"** badge.
- **Given** multiple members are on a board,
  **When** I view the board,
  **Then** I see a per-member activity summary (number of cards assigned to each member) in the board sidebar.

---

## UX & Design Principles

- **Minimal & Clean:** Follow Trello's proven minimal aesthetic — white/light background, colored list headers, card shadows.
- **Drag handles** must be visually obvious on hover.
- **Optimistic UI:** Card/list mutations should update the UI immediately; roll back with an error toast on failure.
- **Responsive:** Boards should be horizontally scrollable on smaller screens; dashboard cards reflow to a single column on mobile.
- **Accessibility:** All interactive elements must be keyboard-navigable; color is never the sole indicator of meaning.

---

## Success Metrics

| Metric | Target |
|---|---|
| Real-time update latency | < 1 second p95 |
| Time-to-interactive (board open) | < 2 seconds on broadband |
| Auth success rate | > 99.5% |
| User task completion (create card → move to Done) | Measurable via funnel analytics |

---

## Out of Scope for v1

- Email notifications
- Card checklists / sub-tasks
- File attachments
- Board templates
- Public / shareable board links
- Search across boards
- Activity log / audit trail
- Third-party OAuth (Google, GitHub)
