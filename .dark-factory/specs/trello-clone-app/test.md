# Test Spec: trello-clone-app

**Version:** 1.0
**Date:** 2026-03-23
**Status:** Draft
**Depends on:** [product.md](./product.md) · [functional.md](./functional.md) · [technical.md](./technical.md) · [ui.md](./ui.md)

---

## Table of Contents

1. [Testing Strategy](#1-testing-strategy)
2. [Test Environment & Setup](#2-test-environment--setup)
3. [Authentication Tests](#3-authentication-tests)
   - 3.1 [Registration](#31-registration)
   - 3.2 [Login](#32-login)
   - 3.3 [Logout](#33-logout)
   - 3.4 [Session Persistence & Token Refresh](#34-session-persistence--token-refresh)
4. [Dashboard Tests](#4-dashboard-tests)
5. [Board Tests](#5-board-tests)
   - 5.1 [Create a Board](#51-create-a-board)
   - 5.2 [View a Board](#52-view-a-board)
   - 5.3 [Board Settings & Rename](#53-board-settings--rename)
   - 5.4 [Invite & Remove Members](#54-invite--remove-members)
   - 5.5 [Delete a Board](#55-delete-a-board)
6. [List Tests](#6-list-tests)
   - 6.1 [Create a List](#61-create-a-list)
   - 6.2 [Rename a List](#62-rename-a-list)
   - 6.3 [Reorder Lists](#63-reorder-lists)
   - 6.4 [Delete a List](#64-delete-a-list)
   - 6.5 [Mark List as Done](#65-mark-list-as-done)
7. [Card Tests](#7-card-tests)
   - 7.1 [Create a Card](#71-create-a-card)
   - 7.2 [Edit a Card](#72-edit-a-card)
   - 7.3 [Assign Members to a Card](#73-assign-members-to-a-card)
   - 7.4 [Move Cards (Drag & Drop)](#74-move-cards-drag--drop)
   - 7.5 [Delete a Card](#75-delete-a-card)
8. [Real-Time Collaboration Tests](#8-real-time-collaboration-tests)
   - 8.1 [Live Board Updates](#81-live-board-updates)
   - 8.2 [Active Users Indicator](#82-active-users-indicator)
   - 8.3 [Card Interaction Indicator](#83-card-interaction-indicator)
9. [Progress Tracking Tests](#9-progress-tracking-tests)
   - 9.1 [Board-Level Progress Bar](#91-board-level-progress-bar)
   - 9.2 [List Card Count Badge](#92-list-card-count-badge)
   - 9.3 [Due Date Badges](#93-due-date-badges)
   - 9.4 [Per-Member Assignment Summary](#94-per-member-assignment-summary)
10. [Navigation & Routing Tests](#10-navigation--routing-tests)
11. [Global UI Behavior Tests](#11-global-ui-behavior-tests)
    - 11.1 [Optimistic UI & Rollback](#111-optimistic-ui--rollback)
    - 11.2 [Toast Notifications](#112-toast-notifications)
    - 11.3 [Loading States](#113-loading-states)
    - 11.4 [Keyboard Accessibility](#114-keyboard-accessibility)
12. [Notification Tests](#12-notification-tests)
13. [Error & Edge Case Tests](#13-error--edge-case-tests)
14. [API Contract Tests](#14-api-contract-tests)
15. [WebSocket Event Tests](#15-websocket-event-tests)
16. [Performance Tests](#16-performance-tests)

---

## 1. Testing Strategy

### Test Pyramid

| Layer | Framework | Scope | Target Coverage |
|---|---|---|---|
| **Unit** | Vitest | Pure functions, utilities, Zustand store reducers, Zod schemas, progress calculations | ≥ 80% |
| **Integration** | Vitest + Supertest | REST API endpoints (request → response → DB), WebSocket event handlers | ≥ 75% |
| **Component** | Vitest + React Testing Library | Individual React components in isolation with mocked data | ≥ 70% |
| **End-to-End** | Playwright | Full user flows in a real browser against a test server | Critical paths |

### Critical Paths for E2E Coverage

1. Guest → Register → Create Board → Add List → Add Card → Move Card to Done → View Progress
2. User A Login → Invite User B → User B sees board in real time → User A observes User B's changes
3. Login → Existing session → Auto-redirect to dashboard (session persistence)
4. Card drag-and-drop failure → Optimistic rollback → Error toast

### Test Data Strategy

- Each test suite uses **isolated test database transactions** that are rolled back after the suite completes.
- Shared fixtures (users, boards) are created in `beforeAll` hooks and scoped per `describe` block.
- WebSocket/real-time tests spin up a **dedicated test Socket.IO server** on a random port.
- Passwords in test fixtures: `TestPass123!` (meets 8-char minimum, used consistently).

---

## 2. Test Environment & Setup

### Prerequisites

```
Node.js >= 20 LTS
PostgreSQL test database: trello_clone_test
Redis test instance: localhost:6380 (separate from dev)
```

### Environment Variables for Tests

```
DATABASE_URL=postgresql://user:pass@localhost:5432/trello_clone_test
REDIS_URL=redis://localhost:6380
JWT_SECRET=test-secret-key-do-not-use-in-prod
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=30d
NODE_ENV=test
```

### Setup / Teardown Convention

- `beforeAll`: migrate DB, seed shared fixtures, start WebSocket server
- `beforeEach`: reset mutable state (toast store, drag state)
- `afterEach`: rollback any DB writes made during the test
- `afterAll`: drop test data, close connections

---

## 3. Authentication Tests

### 3.1 Registration

```gherkin
Feature: User Registration

  Background:
    Given the database has no existing account for "newuser@example.com"
    And I am on the "/register" page

  Scenario: Successful registration with valid data
    When I fill in "Full Name" with "Alice Smith"
    And I fill in "Email" with "newuser@example.com"
    And I fill in "Password" with "TestPass123!"
    And I fill in "Confirm Password" with "TestPass123!"
    And I click "Create Account"
    Then my account is created in the database
    And I am automatically logged in
    And I am redirected to "/dashboard"

  Scenario: Registration fails with duplicate email
    Given an account already exists for "existing@example.com"
    When I fill in "Email" with "existing@example.com"
    And I fill in all other required fields with valid data
    And I click "Create Account"
    Then I see an inline error on the Email field: "An account with this email already exists."
    And no new account is created in the database

  Scenario: Registration fails with short password
    When I fill in "Password" with "short1"
    And I fill in "Confirm Password" with "short1"
    And I click "Create Account"
    Then I see an inline error on the Password field: "Password must be at least 8 characters."
    And no new account is created

  Scenario: Registration fails when passwords do not match
    When I fill in "Password" with "TestPass123!"
    And I fill in "Confirm Password" with "DifferentPass!"
    And I click "Create Account"
    Then I see an inline error on the Confirm Password field: "Passwords do not match."

  Scenario: Registration fails when required fields are blank
    When I leave "Full Name" blank
    And I leave "Email" blank
    And I click "Create Account"
    Then I see an inline error on the "Full Name" field: "This field is required."
    And I see an inline error on the "Email" field: "This field is required."

  Scenario: Navigate to login from registration page
    When I click the "Log in" link
    Then I am navigated to "/login"
```

---

### 3.2 Login

```gherkin
Feature: User Login

  Background:
    Given a registered account exists with email "user@example.com" and password "TestPass123!"
    And I am on the "/login" page

  Scenario: Successful login with correct credentials
    When I fill in "Email" with "user@example.com"
    And I fill in "Password" with "TestPass123!"
    And I click "Log In"
    Then I am authenticated
    And I am redirected to "/dashboard"

  Scenario: Successful login redirects to original destination
    Given I was redirected to "/login?redirect=/board/abc123" from a protected route
    When I fill in correct credentials
    And I click "Log In"
    Then I am redirected to "/board/abc123"

  Scenario: Login fails with wrong password
    When I fill in "Email" with "user@example.com"
    And I fill in "Password" with "WrongPassword!"
    And I click "Log In"
    Then I see a form-level error: "Invalid email or password."
    And neither field is cleared
    And I remain on the "/login" page

  Scenario: Login fails with unregistered email
    When I fill in "Email" with "nobody@example.com"
    And I fill in "Password" with "AnyPassword1!"
    And I click "Log In"
    Then I see a form-level error: "Invalid email or password."
    And no hint is given that the email is not registered

  Scenario: Login fails with blank fields
    When I leave "Email" blank
    And I leave "Password" blank
    And I click "Log In"
    Then the "Email" field shows: "This field is required."
    And the "Password" field shows: "This field is required."
    And the form is not submitted

  Scenario: Authenticated user visiting login page is redirected
    Given I have a valid active session
    When I navigate to "/login"
    Then I am automatically redirected to "/dashboard"

  Scenario: Login API server error shows toast
    Given the login API returns a 500 error
    When I fill in valid credentials and click "Log In"
    Then a toast notification shows: "Something went wrong. Please try again."
    And the form remains fillable
```

---

### 3.3 Logout

```gherkin
Feature: User Logout

  Background:
    Given I am logged in as "user@example.com"

  Scenario: Successful logout clears session
    When I click the user avatar in the top-right corner
    And I click "Log out"
    Then my refresh token is invalidated on the server
    And my local session is cleared
    And I am redirected to "/login"

  Scenario: Accessing protected route after logout redirects to login
    Given I have just logged out
    When I navigate to "/dashboard"
    Then I am redirected to "/login?redirect=/dashboard"
```

---

### 3.4 Session Persistence & Token Refresh

```gherkin
Feature: Session Persistence

  Scenario: Session persists across browser tab close and reopen
    Given I am logged in with a valid refresh token cookie
    When I close the browser tab
    And I reopen the browser and navigate to "/dashboard"
    Then I remain logged in without re-entering credentials

  Scenario: Expired access token is silently refreshed
    Given my access token has expired
    And my refresh token is still valid
    When I make an authenticated API request (e.g., fetch board data)
    Then a new access token is obtained transparently
    And the original request completes successfully
    And I am not prompted to log in

  Scenario: Expired refresh token redirects to login
    Given both my access token and refresh token have expired
    When I attempt to navigate to "/dashboard"
    Then I am redirected to "/login"
```

---

## 4. Dashboard Tests

```gherkin
Feature: User Dashboard

  Background:
    Given I am logged in as "alice@example.com"

  Scenario: Dashboard shows owned boards under "My Boards"
    Given I own boards "Project Alpha" and "Personal Tasks"
    When I navigate to "/dashboard"
    Then I see "Project Alpha" and "Personal Tasks" listed under "My Boards"
    And they are sorted by most recently updated (newest first)

  Scenario: Dashboard shows invited boards under "Shared With Me"
    Given I have been invited to board "Team Backlog" owned by another user
    When I navigate to "/dashboard"
    Then I see "Team Backlog" listed under "Shared With Me"

  Scenario: Empty state when user has no boards
    Given I have no boards
    When I navigate to "/dashboard"
    Then I see the text "You have no boards yet"
    And I see a "Create your first board" button

  Scenario: Clicking a board card navigates to the board
    Given I own a board with id "board-123" named "My Board"
    When I click the board card for "My Board"
    Then I am navigated to "/board/board-123"

  Scenario: Clicking "+ New Board" opens the Create Board modal
    When I click "+ New Board"
    Then the Create Board modal opens

  Scenario: New shared board appears on dashboard in real time
    Given another user invites me to their board "Shared Project"
    When the invitation is processed
    Then "Shared Project" appears under "Shared With Me" without a page refresh

  Scenario: Deleted board disappears from dashboard in real time
    Given I own board "Old Project"
    When I delete "Old Project"
    Then "Old Project" is immediately removed from the "My Boards" section
```

---

## 5. Board Tests

### 5.1 Create a Board

```gherkin
Feature: Create a Board

  Background:
    Given I am logged in
    And the Create Board modal is open

  Scenario: Successful board creation with a valid name
    When I enter "Sprint Board" in the Board Name field
    And I click "Create Board"
    Then a new board named "Sprint Board" is created in the database
    And I am set as Board Admin for the new board
    And I am navigated to the new board page at "/board/:boardId"

  Scenario: Board creation with a custom background color
    When I enter "Design Tasks" in the Board Name field
    And I select the green background color
    And I click "Create Board"
    Then the new board is created with the green background color
    And I am navigated to the board

  Scenario: Board creation fails with blank name
    When I leave the Board Name field blank
    And I click "Create Board"
    Then I see: "Board name is required."
    And no board is created

  Scenario: Board name is capped at 100 characters
    When I type a string of 110 characters into the Board Name field
    Then the input contains exactly 100 characters
    And a character counter shows "100/100"

  Scenario: Closing modal with Escape does not create a board
    When I press Escape
    Then the modal closes
    And no board is created

  Scenario: Closing modal by clicking outside does not create a board
    When I click outside the modal overlay
    Then the modal closes
    And no board is created
```

---

### 5.2 View a Board

```gherkin
Feature: View a Board

  Scenario: Board loads with lists and cards in correct order
    Given I have access to board "Sprint Board" with lists ["To Do", "In Progress", "Done"]
    And "To Do" contains cards ["Task A", "Task B"] in that order
    When I navigate to "/board/:boardId"
    Then I see the board header titled "Sprint Board"
    And I see the lists displayed horizontally: "To Do", "In Progress", "Done"
    And I see "Task A" above "Task B" in the "To Do" list

  Scenario: Unauthorized user cannot view a board
    Given I do not have access to board "Private Board"
    When I navigate to "/board/private-board-id"
    Then I see the message "Board Not Found or Access Denied"
    And I see a link back to my dashboard

  Scenario: Board with many lists is horizontally scrollable
    Given a board has 15 lists that exceed the viewport width
    When I view the board
    Then the list container is horizontally scrollable
    And all lists are accessible by scrolling
```

---

### 5.3 Board Settings & Rename

```gherkin
Feature: Board Settings and Rename

  Scenario: Board Admin can rename the board inline
    Given I am a Board Admin on "Old Name Board"
    When I click the board name in the header
    And I edit the name to "New Name Board"
    And I press Enter
    Then the board name is updated to "New Name Board" in the database
    And the header displays "New Name Board" immediately

  Scenario: Non-admin member cannot edit the board name
    Given I am a Member (not admin) on a board
    When I click the board name in the header
    Then the name field is read-only and no edit cursor appears

  Scenario: Board Settings panel shows correct sections for admin
    Given I am a Board Admin
    When I open Board Settings
    Then I see sections: board name, background color picker, member list, and "Delete Board" danger zone
```

---

### 5.4 Invite & Remove Members

```gherkin
Feature: Board Member Management

  Background:
    Given I am a Board Admin on "Alpha Board"
    And I am in the Board Settings Members tab

  Scenario: Invite a registered user by email
    Given a registered user exists with email "bob@example.com" and name "Bob"
    When I enter "bob@example.com" in the invite input
    And I click "Invite"
    Then "Bob" is added as a Member of the board
    And "Bob" appears in the board members list
    And "Alpha Board" appears on Bob's dashboard under "Shared With Me" in real time

  Scenario: Invite fails for unregistered email
    When I enter "ghost@example.com" in the invite input
    And I click "Invite"
    Then I see: "No account found with that email."
    And no member is added

  Scenario: Invite fails for already-a-member email
    Given "charlie@example.com" is already a member of the board
    When I enter "charlie@example.com" in the invite input
    And I click "Invite"
    Then I see: "This user is already a member of the board."

  Scenario: Remove a member from the board
    Given "dave@example.com" is a member of the board
    When I click "Remove" next to Dave's name
    And I confirm in the dialog
    Then Dave loses access to the board immediately
    And "Alpha Board" disappears from Dave's dashboard
```

---

### 5.5 Delete a Board

```gherkin
Feature: Delete a Board

  Background:
    Given I am a Board Admin on "Doomed Board"

  Scenario: Board Admin deletes a board after confirmation
    When I click "Delete Board" in Board Settings
    Then a confirmation dialog appears: "Are you sure you want to delete 'Doomed Board'? This cannot be undone."
    When I type "Doomed Board" in the confirmation input
    And I click "Delete"
    Then the board, all its lists, and all its cards are deleted from the database
    And I am redirected to "/dashboard"

  Scenario: Cancelling deletion keeps the board
    When I click "Delete Board"
    And the confirmation dialog appears
    When I click "Cancel"
    Then the dialog closes
    And the board still exists

  Scenario: Delete Board option is hidden from Members
    Given I am a Member (not admin) on a board
    When I view Board Settings
    Then the "Delete Board" option is not visible
```

---

## 6. List Tests

### 6.1 Create a List

```gherkin
Feature: Create a List

  Background:
    Given I am a Member on a board
    And I am viewing the board

  Scenario: Successfully create a list with a valid name
    When I click "+ Add a list"
    And an inline text input appears
    And I type "To Do" and press Enter
    Then a new list named "To Do" is created at the rightmost position
    And the list is immediately visible to all board members

  Scenario: Pressing Escape dismisses the list input without creating a list
    When I click "+ Add a list"
    And I press Escape
    Then the input is dismissed
    And no list is created

  Scenario: Submitting an empty list name does nothing
    When I click "+ Add a list"
    And I press Enter without typing
    Then no list is created
    And the input remains open and focused

  Scenario: Board is limited to 50 lists
    Given the board already has 50 lists
    When I try to click "+ Add a list"
    Then I see: "Boards are limited to 50 lists."
    And the add list input is hidden
```

---

### 6.2 Rename a List

```gherkin
Feature: Rename a List

  Background:
    Given a board has a list named "Old Name"

  Scenario: Successfully rename a list
    When I click on the list title "Old Name"
    And the title becomes an editable inline input
    And I clear the field and type "New Name"
    And I press Enter
    Then the list name is updated to "New Name" in the database
    And all board members see "New Name" in real time

  Scenario: Rename a list by clicking outside the input
    When I click on the list title and type "Updated Name"
    And I click outside the input
    Then the list name is saved as "Updated Name"

  Scenario: Clearing a list name and saving restores the original
    When I click on the list title
    And I clear all text from the input
    And I press Enter
    Then the original name is restored
    And a tooltip shows: "List name cannot be empty."
```

---

### 6.3 Reorder Lists

```gherkin
Feature: Reorder Lists via Drag and Drop

  Background:
    Given a board has lists: ["Backlog", "In Progress", "Review", "Done"]

  Scenario: Drag a list to a new horizontal position
    When I click and hold the drag handle of "Review"
    And I drag it to the position between "Backlog" and "In Progress"
    And I release
    Then the list order becomes: ["Backlog", "Review", "In Progress", "Done"]
    And the new order is persisted in the database
    And all board members see the updated order in real time

  Scenario: Pressing Escape during a drag cancels the move
    When I start dragging "In Progress"
    And I press Escape before releasing
    Then "In Progress" returns to its original position
    And the list order is unchanged
```

---

### 6.4 Delete a List

```gherkin
Feature: Delete a List

  Background:
    Given a board has a list named "Old Backlog" with 3 cards

  Scenario: Member deletes a list after confirming
    When I open the overflow menu (⋯) for "Old Backlog"
    And I click "Delete List"
    Then a confirmation dialog shows: "Delete 'Old Backlog'? All cards in this list will also be deleted."
    When I click "Delete"
    Then "Old Backlog" and all 3 of its cards are removed from the database
    And the list disappears from the board for all users in real time

  Scenario: Cancelling deletion keeps the list
    When I open the overflow menu and click "Delete List"
    And the confirmation dialog appears
    When I click "Cancel"
    Then the dialog closes
    And "Old Backlog" and its cards still exist
```

---

### 6.5 Mark List as Done

```gherkin
Feature: Mark a List as the Done List

  Background:
    Given I am a Board Admin
    And the board has lists: ["To Do", "In Progress", "Done"]

  Scenario: Board Admin marks a list as the Done list
    When I open the overflow menu for "In Progress"
    And I click "Mark as Done List"
    Then "In Progress" receives a green checkmark badge on its header
    And the board progress bar recalculates using "In Progress" as the done reference

  Scenario: Marking a new Done list removes the previous designation
    Given "Done" is currently the designated Done list
    When I mark "In Progress" as the Done list
    Then "Done" loses its Done list designation (badge removed)
    And "In Progress" becomes the Done list

  Scenario: Default Done list is the rightmost list when none is designated
    Given no list is explicitly marked as the Done list
    When the board renders
    Then the rightmost list is used as the Done reference for the progress bar

  Scenario: Only Board Admin sees the "Mark as Done List" option
    Given I am a Member (not admin)
    When I open a list's overflow menu
    Then I do not see the "Mark as Done List" option
```

---

## 7. Card Tests

### 7.1 Create a Card

```gherkin
Feature: Create a Card

  Background:
    Given I am a Member on a board with list "To Do"

  Scenario: Create a card and input stays open for more
    When I click "+ Add a card" in "To Do"
    And I type "Fix login bug" and press Enter
    Then a card titled "Fix login bug" is created at the bottom of "To Do"
    And the card is immediately visible to all board members
    And the inline input remains open for adding another card

  Scenario: Pressing Escape dismisses the card input without creating a card
    When I click "+ Add a card"
    And I press Escape
    Then the input is dismissed
    And no card is created

  Scenario: Pressing Enter with empty input does not create a card
    When I click "+ Add a card"
    And I press Enter without typing
    Then no card is created
    And the input remains open and focused

  Scenario: Card title is capped at 200 characters
    When I click "+ Add a card"
    And I type a string of 210 characters
    Then the input contains exactly 200 characters
    And a character counter shows "200/200"

  Scenario: List is limited to 500 cards
    Given "To Do" already has 500 cards
    When I try to click "+ Add a card"
    Then I see: "Lists are limited to 500 cards."
    And the add card input is hidden
```

---

### 7.2 Edit a Card

```gherkin
Feature: Edit a Card

  Background:
    Given a board has a card titled "Fix login bug" with no description

  Scenario: Opening a card shows its current details
    When I click the card "Fix login bug"
    Then the Card Detail Modal opens
    And I see the title "Fix login bug"
    And I see empty description, no due date, no labels, and no assigned members

  Scenario: Editing the card title saves on blur
    Given the Card Detail Modal is open
    When I click the title field
    And I change the title to "Fix OAuth login bug"
    And I click outside the title field
    Then the card title is saved as "Fix OAuth login bug" in the database
    And the board card thumbnail immediately shows the updated title for all members

  Scenario: Adding a description saves on blur
    Given the Card Detail Modal is open
    When I click the description editor
    And I type "Steps to reproduce: ..."
    And I click outside the description editor
    Then the description is saved
    And a rendered markdown preview is shown

  Scenario: Setting a due date persists and shows on thumbnail
    Given the Card Detail Modal is open
    When I click the due date picker
    And I select the date "2026-04-01"
    Then the due date is saved
    And "Apr 1" is shown on the card thumbnail on the board

  Scenario: Clearing a due date removes it
    Given a card has due date "2026-04-01" set
    And the Card Detail Modal is open
    When I remove the due date
    Then no due date is shown on the card or thumbnail

  Scenario: Selecting a label color adds a color band to the thumbnail
    Given the Card Detail Modal is open
    When I select the "red" label from the label picker
    Then a red color band appears on the card thumbnail on the board

  Scenario: Closing the modal via Escape closes without creating changes
    Given the Card Detail Modal is open and no edits have been saved
    When I press Escape
    Then the modal closes
    And no unsaved changes are persisted
```

---

### 7.3 Assign Members to a Card

```gherkin
Feature: Assign Members to a Card

  Background:
    Given a board has members "Alice" and "Bob"
    And a card "Task 1" is open in the Card Detail Modal

  Scenario: Assigning a member adds their avatar to the card thumbnail
    When I click "Members" in the Card Detail Modal
    And I select "Bob" from the dropdown
    Then Bob is assigned to "Task 1" in the database
    And Bob's avatar appears on the card thumbnail
    And Bob receives an in-app notification badge

  Scenario: Unassigning a member removes their avatar
    Given Bob is already assigned to the card
    When I click "Members"
    And I click Bob's name to toggle him off
    Then Bob is unassigned from the card
    And Bob's avatar is removed from the card thumbnail

  Scenario: Card thumbnail shows up to 3 avatars with overflow indicator
    Given 5 members are assigned to a card
    When I view the board
    Then 3 avatars are shown on the card thumbnail
    And a "+2" overflow indicator is shown
```

---

### 7.4 Move Cards (Drag & Drop)

```gherkin
Feature: Move Cards via Drag and Drop

  Background:
    Given a board has lists "To Do" (with "Task A") and "In Progress" (empty)

  Scenario: Drag a card from one list to another
    When I drag "Task A" from "To Do" to "In Progress"
    And I release it
    Then "Task A" appears in "In Progress" immediately (optimistic UI)
    And the move is persisted in the database
    And all board members see "Task A" in "In Progress" in real time

  Scenario: Ghost placeholder shows target drop position during drag
    When I start dragging "Task A"
    And I hover over "In Progress"
    Then a ghost card placeholder is shown indicating where the card will land

  Scenario: Reorder a card within the same list
    Given "To Do" contains cards ["Task A", "Task B", "Task C"]
    When I drag "Task C" to the position above "Task A"
    And I release
    Then the order becomes ["Task C", "Task A", "Task B"]
    And the new order is persisted for all members

  Scenario: Failed card move triggers rollback and error toast
    Given the server returns a network error for the move request
    When I drag "Task A" from "To Do" to "In Progress"
    Then the card visually appears in "In Progress" immediately (optimistic)
    And after the network error is received, the card snaps back to "To Do"
    And an error toast shows: "Failed to move card. Please try again."
```

---

### 7.5 Delete a Card

```gherkin
Feature: Delete a Card

  Background:
    Given the Card Detail Modal is open for card "Fix login bug"

  Scenario: Deleting a card after confirmation removes it from the board
    When I click "Delete Card"
    Then a confirmation dialog shows: "Delete this card? This cannot be undone."
    When I click "Delete"
    Then the card is permanently removed from the database
    And the card disappears from the board for all users in real time
    And the Card Detail Modal closes

  Scenario: Cancelling card deletion keeps the card
    When I click "Delete Card"
    And the confirmation dialog appears
    When I click "Cancel"
    Then the dialog closes
    And the Card Detail Modal remains open
    And the card still exists in the list
```

---

## 8. Real-Time Collaboration Tests

### 8.1 Live Board Updates

> These scenarios require two concurrent authenticated sessions (User A and User B) both viewing the same board.

```gherkin
Feature: Live Board Updates for Collaborators

  Background:
    Given User A and User B are both viewing "Shared Board"

  Scenario: New list created by User A appears on User B's board
    When User A creates a new list "QA"
    Then User B sees the "QA" list appear on the board within 1 second
    And no page refresh is required

  Scenario: Card moved by User A is reflected on User B's board
    Given "Task X" is in list "To Do"
    When User A drags "Task X" to "In Progress"
    Then User B sees "Task X" in "In Progress" within 1 second

  Scenario: List renamed by User A updates for User B
    When User A renames "To Do" to "Backlog"
    Then User B sees the list header change to "Backlog" within 1 second

  Scenario: Card deleted by User A disappears from User B's board
    When User A deletes "Task X"
    Then User B's board no longer shows "Task X" within 1 second

  Scenario: List deleted by User A disappears entirely from User B's board
    When User A deletes the "QA" list (with cards)
    Then User B's board removes the entire "QA" list column within 1 second
```

---

### 8.2 Active Users Indicator

```gherkin
Feature: Active Users Indicator

  Background:
    Given User A is viewing "Shared Board"

  Scenario: User B's avatar appears when they join the board
    When User B opens "Shared Board"
    Then User A sees User B's avatar in the Active Users bar within 2 seconds

  Scenario: User B's avatar is removed when they leave the board
    Given User B's avatar is shown in the Active Users bar
    When User B navigates away from the board
    Then User A no longer sees User B's avatar within 5 seconds

  Scenario: User B's avatar is removed when they log out
    Given User B's avatar is shown in the Active Users bar
    When User B logs out
    Then User A no longer sees User B's avatar within 5 seconds

  Scenario: Overflow indicator for more than 5 active users
    Given 6 users are actively viewing the board
    When I look at the Active Users bar
    Then I see 4 avatars
    And a "+2 more" indicator is shown
    When I hover over "+2 more"
    Then a tooltip shows the names of all 6 active users

  Scenario: Hovering an avatar shows full name and join time
    Given User B has been on the board for 3 minutes
    When I hover over User B's avatar
    Then a tooltip shows: "Bob Smith — active 3 min ago"
```

---

### 8.3 Card Interaction Indicator

```gherkin
Feature: Card Interaction Indicators

  Background:
    Given User A and User B are both viewing the same board

  Scenario: User B sees interaction indicator when User A is dragging a card
    When User A starts dragging "Task Y"
    Then User B sees a colored border on "Task Y"
    And User A's avatar badge is shown on the corner of "Task Y"

  Scenario: User B sees "Being edited" indicator when User A opens a card modal
    When User A opens the Card Detail Modal for "Task Z"
    Then User B sees a pulsing border on "Task Z"
    And User A's avatar badge is shown on "Task Z"

  Scenario: Indicator is removed when User A stops interacting with the card
    Given User A has been dragging "Task Y" and the indicator is showing for User B
    When User A releases the card and the drag ends
    Then the interaction indicator on "Task Y" disappears for User B within 2 seconds

  Scenario: Indicator is removed when User A closes the Card Detail Modal
    Given User A has the Card Detail Modal open for "Task Z"
    When User A closes the modal
    Then the "Being edited" indicator disappears from "Task Z" for User B within 2 seconds
```

---

## 9. Progress Tracking Tests

### 9.1 Board-Level Progress Bar

```gherkin
Feature: Board-Level Progress Bar

  Background:
    Given a board has lists "To Do", "In Progress", and "Done" (the designated Done list)

  Scenario: Progress bar shows correct percentage on load
    Given 3 cards are in "Done" and 7 cards are in other lists (10 total)
    When I open the board
    Then the progress bar shows 30%
    And the label reads "3 / 10 cards done"

  Scenario: Progress bar updates in real time when a card is moved to Done
    Given the progress bar shows "2 / 10 cards done" (20%)
    When a card is moved into "Done"
    Then the progress bar updates to "3 / 10 cards done" (30%) in real time for all members

  Scenario: Progress bar decreases in real time when a card is moved out of Done
    Given the progress bar shows "5 / 10 cards done" (50%)
    When a card is moved out of "Done" into "In Progress"
    Then the progress bar updates to "4 / 10 cards done" (40%) in real time for all members

  Scenario: Empty board shows 0% progress
    Given the board has no cards
    When the board renders
    Then the progress bar shows 0%
    And the label reads "No cards yet"

  Scenario: 100% completion triggers celebratory visual
    Given 9 out of 10 cards are in "Done"
    When the last card is moved into "Done"
    Then the progress bar shows 100%
    And a confetti animation plays on the transition to 100%
```

---

### 9.2 List Card Count Badge

```gherkin
Feature: List Card Count Badge

  Scenario: Card count badge shows correct number
    Given a list "To Do" contains 4 cards
    When I view the board
    Then the "To Do" list header shows a badge: "4 cards"

  Scenario: Card count badge shows "0 cards" for empty lists
    Given a list "Done" has no cards
    When I view the board
    Then the "Done" list header shows "0 cards" (badge is not hidden)

  Scenario: Card count updates when a card is added
    Given "To Do" shows "3 cards"
    When a card is added to "To Do"
    Then the badge immediately updates to "4 cards" for all users

  Scenario: Card count updates when a card is moved to another list
    Given "To Do" shows "4 cards" and "In Progress" shows "2 cards"
    When a card is moved from "To Do" to "In Progress"
    Then "To Do" shows "3 cards"
    And "In Progress" shows "3 cards"
    And both badges update immediately for all users
```

---

### 9.3 Due Date Badges

```gherkin
Feature: Due Date Badges on Cards

  Background:
    Given the current date/time is "2026-03-23 10:00 UTC"

  Scenario: Card with due date more than 24 hours away shows neutral text
    Given a card has due date "2026-03-25" and is NOT in the Done list
    When the board renders
    Then the card displays the due date in neutral gray text (e.g., "Mar 25")
    And no badge is shown

  Scenario: Card due within 24 hours shows "Due Soon" badge
    Given a card has due date "2026-03-24 08:00 UTC" and is NOT in the Done list
    When the board renders
    Then the card displays an orange "Due Soon" badge

  Scenario: Card past due date shows "Overdue" badge
    Given a card has due date "2026-03-22" and is NOT in the Done list
    When the board renders
    Then the card displays a red "Overdue" badge

  Scenario: Card in Done list shows no Due Soon or Overdue badge
    Given a card has due date "2026-03-20" (overdue) and IS in the Done list
    When the board renders
    Then the card does NOT show "Overdue" or "Due Soon"
    And the due date is displayed with a strikethrough or green checkmark

  Scenario: "Overdue" badge disappears when card is moved to Done list
    Given a card shows "Overdue" badge in "In Progress"
    When the card is moved into "Done"
    Then the "Overdue" badge is replaced by a green completion indicator
```

---

### 9.4 Per-Member Assignment Summary

```gherkin
Feature: Per-Member Assignment Summary in Board Sidebar

  Background:
    Given a board has members "Alice" (3 cards assigned), "Bob" (1 card assigned), and "Carol" (0 cards assigned)

  Scenario: Sidebar shows correct assignment counts per member
    When I open the Board Sidebar
    Then I see a "Members" section
    And "Alice" shows "3 cards"
    And "Bob" shows "1 card"
    And "Carol" shows "0 cards"

  Scenario: Members with 0 assigned cards are still listed
    When I open the Board Sidebar
    Then "Carol" is listed with "0 cards" (not hidden)

  Scenario: Assignment count updates in real time when a card is assigned
    Given the sidebar shows "Bob — 1 card"
    When a card is assigned to Bob
    Then the sidebar updates to "Bob — 2 cards" in real time for all board members

  Scenario: Assignment count updates in real time when a card is unassigned
    Given the sidebar shows "Alice — 3 cards"
    When a card is unassigned from Alice
    Then the sidebar updates to "Alice — 2 cards" in real time
```

---

## 10. Navigation & Routing Tests

```gherkin
Feature: Protected Routes and Navigation

  Scenario: Unauthenticated user is redirected to login from dashboard
    Given I am not authenticated
    When I navigate to "/dashboard"
    Then I am redirected to "/login?redirect=/dashboard"

  Scenario: Unauthenticated user is redirected to login from board page
    Given I am not authenticated
    When I navigate to "/board/some-board-id"
    Then I am redirected to "/login?redirect=/board/some-board-id"

  Scenario: Authenticated user visiting /login is redirected to dashboard
    Given I have a valid active session
    When I navigate to "/login"
    Then I am redirected to "/dashboard"

  Scenario: Authenticated user visiting /register is redirected to dashboard
    Given I have a valid active session
    When I navigate to "/register"
    Then I am redirected to "/dashboard"

  Scenario: Unknown route shows 404 page
    Given I am authenticated
    When I navigate to "/this-page-does-not-exist"
    Then I see a 404 Not Found page
    And I see a "Go to Dashboard" button

  Scenario: Clicking "Go to Dashboard" from 404 page navigates home
    Given I am on the 404 page
    When I click "Go to Dashboard"
    Then I am navigated to "/dashboard"

  Scenario: Landing page "/" is accessible to unauthenticated users
    Given I am not authenticated
    When I navigate to "/"
    Then I see the landing page
    And I see "Log In" and "Register" call-to-action buttons
```

---

## 11. Global UI Behavior Tests

### 11.1 Optimistic UI & Rollback

```gherkin
Feature: Optimistic UI and Error Rollback

  Scenario: Card creation updates UI before server confirmation
    When I create a card "Optimistic Task"
    Then "Optimistic Task" appears in the list immediately
    Before the server has confirmed the creation

  Scenario: Failed card creation rolls back the optimistic update
    Given the server returns a 500 error for card creation
    When I attempt to create "Failed Task"
    Then "Failed Task" appears briefly (optimistic)
    And then disappears when the server error is received
    And an error toast is shown

  Scenario: API request timeout (>10 seconds) triggers rollback
    Given the server takes more than 10 seconds to respond to a move request
    When I move "Task A" to a new list
    Then the optimistic update (card in new list) is rolled back
    And "Task A" returns to its original list
    And an error toast is shown
```

---

### 11.2 Toast Notifications

```gherkin
Feature: Toast Notifications

  Scenario: Success toast on board creation
    When a board is successfully created
    Then a success toast shows: "Board created!"
    And it auto-dismisses after 4 seconds

  Scenario: Info toast on board deletion
    When a board is deleted
    Then an info toast shows: "Board deleted."

  Scenario: Success toast when member is invited
    When a member "Bob" is successfully invited
    Then a success toast shows: "Bob has been added to the board."

  Scenario: Error toast on failed card move
    When a card move fails
    Then an error toast shows: "Failed to move card. Please try again."
    And the toast requires manual dismissal (or auto-dismisses after 8 seconds)

  Scenario: Warning toast when going offline
    When the browser loses network connectivity
    Then a warning toast shows: "You are offline. Changes may not be saved."

  Scenario: Warning toast on session expiry
    When the user's session expires
    Then a warning toast shows: "Your session has expired. Please log in again."

  Scenario: Multiple toasts stack in bottom-right corner
    When 3 different toasts are triggered simultaneously
    Then all 3 toasts are visible stacked vertically in the bottom-right corner
```

---

### 11.3 Loading States

```gherkin
Feature: Loading States

  Scenario: Board view shows skeleton screen while data loads
    When I navigate to a board page
    And the board data is still being fetched
    Then a skeleton screen is displayed (not a spinner)
    And the board content renders when data arrives

  Scenario: Inline spinner on card creation button during save
    When I click "Add Card" to submit a card
    And the server request is pending
    Then a subtle spinner appears on the "Add Card" button

  Scenario: No loading indicator during drag and drop
    When I drag and drop a card
    Then no loading indicator is shown during the operation (optimistic UI only)
```

---

### 11.4 Keyboard Accessibility

```gherkin
Feature: Keyboard Accessibility

  Scenario: Tab key navigates between all interactive elements
    Given I am on the board view
    When I press Tab repeatedly
    Then focus moves sequentially through all interactive elements (buttons, inputs, links)

  Scenario: Enter key activates a focused button
    Given a "Create Board" button is focused
    When I press Enter
    Then the Create Board modal opens (same behavior as clicking)

  Scenario: Escape key closes an open modal
    Given the Card Detail Modal is open
    When I press Escape
    Then the modal closes

  Scenario: Escape key dismisses an inline editor
    Given a list title inline editor is active
    When I press Escape
    Then the editor is dismissed and the original title is restored

  Scenario: Enter in card title input saves and opens next card input
    Given the card creation inline input is focused
    When I type "New Task" and press Enter
    Then "New Task" is created
    And the input remains open for the next card entry
```

---

## 12. Notification Tests

```gherkin
Feature: In-App Notifications

  Background:
    Given I am logged in and on the dashboard

  Scenario: Notification badge appears when I am assigned to a card
    Given another user assigns me to card "Fix login bug" on "Alpha Board"
    When the assignment is saved
    Then a red notification badge with count appears on my user avatar in the top navigation

  Scenario: Notification dropdown shows assignment details
    Given I have an unread notification for "Fix login bug"
    When I click the notification bell icon
    Then the dropdown shows: "Jane assigned you to 'Fix login bug' in Alpha Board — 2 min ago"

  Scenario: Clicking a notification navigates to the card
    Given I have a notification for "Fix login bug" on board "Alpha Board"
    When I click the notification
    Then I am navigated to the Alpha Board
    And the Card Detail Modal for "Fix login bug" opens automatically
    And the notification is marked as read

  Scenario: Notification badge disappears when all notifications are read
    Given I have read all notifications
    When I view the notification bell
    Then no badge is shown
```

---

## 13. Error & Edge Case Tests

```gherkin
Feature: Error and Edge Case Handling

  Scenario: Board deleted while I am viewing it shows overlay
    Given I am viewing "Project Alpha"
    When the Board Admin deletes "Project Alpha"
    Then I see a full-page overlay: "This board has been deleted by the admin."
    And I see a "Go to Dashboard" button

  Scenario: Being removed from a board while viewing it shows overlay
    Given I am viewing "Team Board" as a member
    When a Board Admin removes me from the board
    Then I see a full-page overlay: "You have been removed from this board."
    And I see a "Go to Dashboard" button

  Scenario: WebSocket disconnection shows reconnecting banner
    Given I am on a board
    When the WebSocket connection is lost
    Then a yellow persistent banner shows: "Connection lost. Trying to reconnect…"
    And board interactions are disabled

  Scenario: WebSocket reconnection dismisses banner and re-syncs
    Given the yellow reconnecting banner is showing
    When the WebSocket reconnects
    Then the board state is re-synced from the server
    And the yellow banner dismisses automatically

  Scenario: Simultaneous list rename resolves with last-write-wins
    Given User A and User B both try to rename the same list at the same time
    When both renames complete
    Then the list shows the name from the last accepted server request
    And no error is shown to either user
    And both users' boards eventually show the same final name

  Scenario: Simultaneous card move resolves with last-write-wins
    Given User A and User B both drag "Task X" to different lists simultaneously
    When both moves are processed
    Then "Task X" ends up in the position of the last accepted request
    And both users' boards eventually sync to the same final state

  Scenario: Sole Board Admin cannot demote themselves
    Given I am the only Board Admin on a board
    When I try to demote my own role to Member
    Then an error is shown: "You cannot demote yourself as the sole admin. Promote another member first."
    And my role remains Board Admin
```

---

## 14. API Contract Tests

> These are integration tests run via Supertest against the Express API in a test environment.

### Authentication Endpoints

| Endpoint | Method | Test Case | Expected Status |
|---|---|---|---|
| `/api/v1/auth/register` | POST | Valid payload | `201 Created` + user object |
| `/api/v1/auth/register` | POST | Duplicate email | `409 Conflict` + error message |
| `/api/v1/auth/register` | POST | Password < 8 chars | `422 Unprocessable Entity` + Zod validation error |
| `/api/v1/auth/login` | POST | Valid credentials | `200 OK` + `{ accessToken }` + Set-Cookie refresh token |
| `/api/v1/auth/login` | POST | Wrong password | `401 Unauthorized` + generic message |
| `/api/v1/auth/logout` | POST | Valid session | `204 No Content` + clears cookie |
| `/api/v1/auth/refresh` | POST | Valid refresh cookie | `200 OK` + new access token |
| `/api/v1/auth/refresh` | POST | Expired/invalid cookie | `401 Unauthorized` |

### Board Endpoints

| Endpoint | Method | Test Case | Expected Status |
|---|---|---|---|
| `GET /api/v1/boards` | GET | Authenticated user | `200 OK` + array of boards |
| `POST /api/v1/boards` | POST | Valid name | `201 Created` + board object |
| `POST /api/v1/boards` | POST | Missing name | `422 Unprocessable Entity` |
| `GET /api/v1/boards/:boardId` | GET | Valid member | `200 OK` + board with lists/cards |
| `GET /api/v1/boards/:boardId` | GET | Non-member | `403 Forbidden` |
| `PATCH /api/v1/boards/:boardId` | PATCH | Admin renames board | `200 OK` + updated board |
| `PATCH /api/v1/boards/:boardId` | PATCH | Non-admin attempt | `403 Forbidden` |
| `DELETE /api/v1/boards/:boardId` | DELETE | Admin confirms | `204 No Content` |
| `DELETE /api/v1/boards/:boardId` | DELETE | Non-admin attempt | `403 Forbidden` |

### List Endpoints

| Endpoint | Method | Test Case | Expected Status |
|---|---|---|---|
| `POST /api/v1/boards/:boardId/lists` | POST | Valid name, member | `201 Created` + list |
| `POST /api/v1/boards/:boardId/lists` | POST | 51st list (limit exceeded) | `422 Unprocessable Entity` |
| `PATCH /api/v1/boards/:boardId/lists/:listId` | PATCH | Rename, valid member | `200 OK` + list |
| `PATCH /api/v1/boards/:boardId/lists/reorder` | PATCH | Bulk reorder lists after drag-and-drop | `200 OK` |
| `PATCH /api/v1/boards/:boardId/lists/:listId` | PATCH | Mark as Done list (`isDoneList: true`), admin only | `200 OK` + list |
| `DELETE /api/v1/boards/:boardId/lists/:listId` | DELETE | Valid member | `204 No Content` |

### Card Endpoints

| Endpoint | Method | Test Case | Expected Status |
|---|---|---|---|
| `POST /api/v1/boards/:boardId/lists/:listId/cards` | POST | Valid title, member | `201 Created` + card |
| `POST /api/v1/boards/:boardId/lists/:listId/cards` | POST | 501st card (limit exceeded) | `422 Unprocessable Entity` |
| `PATCH /api/v1/cards/:cardId` | PATCH | Edit title/description | `200 OK` + card |
| `PATCH /api/v1/cards/reorder` | PATCH | Move card to different list or reorder within list | `200 OK` |
| `POST /api/v1/cards/:cardId/assignees` | POST | Assign board member | `201 Created` |
| `DELETE /api/v1/cards/:cardId/assignees/:userId` | DELETE | Remove assignee | `204 No Content` |
| `DELETE /api/v1/cards/:cardId` | DELETE | Valid member | `204 No Content` |

---

## 15. WebSocket Event Tests

> These tests verify correct Socket.IO event emission and reception in a test environment with two mock clients.

```gherkin
Feature: WebSocket Event Contract

  Scenario: Server emits "list:created" to all board room members when a list is created
    Given Client A and Client B are both connected to board room "board-123"
    When Client A calls POST /api/v1/boards/board-123/lists with name "QA"
    Then Client B receives a "list:created" event within 1 second
    And the event payload contains: { id, name: "QA", boardId: "board-123", order }

  Scenario: Server emits "card:moved" when a card is moved
    When Client A moves card "card-abc" to list "list-xyz" at position 2
    Then Client B receives a "card:moved" event
    And the payload contains: { id: "card-abc", targetListId: "list-xyz", newOrder }

  Scenario: Server emits "card:deleted" when a card is deleted
    When Client A deletes card "card-abc"
    Then Client B receives a "card:deleted" event
    And the payload contains: { id: "card-abc", listId: "list-123" }

  Scenario: Server emits "presence:updated" when a user joins a board room
    Given Client A is in board room "board-123"
    When Client B connects and joins room "board-123"
    Then Client A receives a "presence:updated" event within 2 seconds
    And the payload contains: { boardId: "board-123", users: [User] }
    And Client B's user object is included in the users array

  Scenario: Server emits "presence:updated" when a user leaves a board room
    Given Client A and Client B are in board room "board-123"
    When Client B disconnects
    Then Client A receives a "presence:updated" event within 5 seconds
    And the payload contains: { boardId: "board-123", users: [User] }
    And Client B's user object is no longer in the users array

  Scenario: Client reconnection re-joins board room and re-syncs state
    Given Client B is connected to board room "board-123"
    When Client B's WebSocket connection is temporarily lost and then restored
    Then Client B automatically re-joins the board room
    And receives the current board state (lists, cards, presence)
```

---

## 16. Performance Tests

> These are not automated Gherkin scenarios but defined benchmarks to be verified with load testing tools (e.g., k6, Lighthouse).

### Frontend Performance

| Metric | Target | Measurement Method |
|---|---|---|
| Time to Interactive (board open) | < 2 seconds on broadband (10 Mbps) | Lighthouse CI on `/board/:id` |
| Largest Contentful Paint (board) | < 2.5 seconds | Lighthouse CI |
| Board skeleton-to-content time | < 500ms after data arrives | React Profiler / manual test |
| Drag-and-drop frame rate | ≥ 60 fps during active drag | Chrome DevTools Performance tab |

### Backend / Real-Time Performance

| Metric | Target | Measurement Method |
|---|---|---|
| Real-time event propagation latency (p95) | ≤ 1 second (card move → all clients updated) | k6 with two concurrent WS clients; measure from emit to receive |
| REST API response time (p95) | < 200ms for all board/list/card endpoints | k6 load test with 50 concurrent users |
| Auth endpoint response time (p95) | < 300ms | k6 load test |
| WebSocket connections per server instance | 500 concurrent without degradation | k6 WebSocket load test |

### Test Scenarios

```
k6 Load Test — Board Operations (50 concurrent virtual users, 5 min):
  - GET /api/boards  → p95 < 200ms
  - GET /api/boards/:id  → p95 < 200ms
  - PATCH /api/cards/:id/move  → p95 < 200ms

k6 Smoke Test — Real-Time Latency:
  - 2 WS clients connect to same board
  - Client A emits card:move every 2 seconds
  - Measure time from REST mutation → WS event received by Client B
  - Assert p95 ≤ 1000ms
```

---

*End of Test Spec v1.0*
