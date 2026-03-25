# Functional Spec: trello-clone-app

**Version:** 1.0
**Date:** 2026-03-23
**Status:** Draft
**Depends on:** [product.md](./product.md)

---

## Overview

This document defines the functional behavior of the Trello Clone application — a real-time, collaborative Kanban board web app. It translates product requirements into detailed user stories, interaction flows, and acceptance criteria that engineering and QA can implement and verify directly.

---

## Table of Contents

1. [User Roles & Permissions](#1-user-roles--permissions)
2. [Authentication](#2-authentication)
3. [Dashboard](#3-dashboard)
4. [Boards](#4-boards)
5. [Lists](#5-lists)
6. [Cards](#6-cards)
7. [Real-Time Collaboration & Presence](#7-real-time-collaboration--presence)
8. [Progress Tracking](#8-progress-tracking)
9. [Navigation & Routing](#9-navigation--routing)
10. [Global UI Behaviors](#10-global-ui-behaviors)
11. [Notifications](#11-notifications)
12. [Error States & Edge Cases](#12-error-states--edge-cases)

---

## 1. User Roles & Permissions

### 1.1 Role Matrix

| Action | Guest | Member | Board Admin |
|---|---|---|---|
| View landing / login page | ✅ | ✅ | ✅ |
| Register / Log in | ✅ | — | — |
| View own dashboard | ❌ | ✅ | ✅ |
| Create a board | ❌ | ✅ | ✅ |
| View boards they belong to | ❌ | ✅ | ✅ |
| Create / edit / move lists | ❌ | ✅ | ✅ |
| Create / edit / move cards | ❌ | ✅ | ✅ |
| Delete a card | ❌ | ✅ | ✅ |
| Delete a list | ❌ | ✅ | ✅ |
| Invite members to a board | ❌ | ❌ | ✅ |
| Remove members from a board | ❌ | ❌ | ✅ |
| Mark a list as "Done" list | ❌ | ❌ | ✅ |
| Delete a board | ❌ | ❌ | ✅ |
| View board settings | ❌ | Read-only | Full |

### 1.2 Role Assignment Rules

- The user who creates a board is automatically assigned **Board Admin** for that board.
- A Board Admin can promote any Member to Board Admin.
- A Board Admin cannot demote themselves if they are the sole admin (must promote another member first).
- Guests attempting to access any protected route are redirected to `/login` with a `redirect` query parameter preserving their intended URL.

---

## 2. Authentication

### 2.1 Registration

**User Story:** As a Guest, I want to register a new account so that I can access boards and collaborate with others.

**Interaction Flow:**

1. Guest navigates to `/register`.
2. Guest fills in: **Full Name** (required), **Email** (required), **Password** (required), **Confirm Password** (required).
3. Guest clicks **"Create Account"**.
4. On success: account is created, user is auto-logged in, and redirected to `/dashboard`.
5. On failure: inline field-level errors are displayed without clearing other fields.

**Acceptance Criteria:**

- **Given** I am on the `/register` page,
  **When** I submit a valid full name, a unique email, and a password of at least 8 characters where Password and Confirm Password match,
  **Then** my account is created, I am automatically logged in, and I am redirected to `/dashboard`.

- **Given** I submit the form with an email address that already has a registered account,
  **When** the server responds,
  **Then** the Email field shows an inline error: *"An account with this email already exists."* and the form is not submitted.

- **Given** I submit a password shorter than 8 characters,
  **When** I click "Create Account",
  **Then** the Password field shows: *"Password must be at least 8 characters."*

- **Given** the Password and Confirm Password fields do not match,
  **When** I click "Create Account",
  **Then** the Confirm Password field shows: *"Passwords do not match."*

- **Given** I leave the Full Name or Email field blank,
  **When** I click "Create Account",
  **Then** the blank field(s) show: *"This field is required."*

- **Given** I am on the registration page,
  **When** I click "Log in" link,
  **Then** I am navigated to `/login`.

---

### 2.2 Login

**User Story:** As a registered user, I want to log in so that I can access my boards and collaborations.

**Interaction Flow:**

1. User navigates to `/login`.
2. User enters **Email** and **Password**.
3. User clicks **"Log In"**.
4. On success: user is redirected to `/dashboard` (or the `redirect` query param URL if present).
5. On failure: a non-specific error message is shown below the form.

**Acceptance Criteria:**

- **Given** I enter a valid email and correct password,
  **When** I click "Log In",
  **Then** I am authenticated and redirected to `/dashboard` (or my original destination if I was redirected from a protected route).

- **Given** I enter a valid email but an incorrect password,
  **When** I click "Log In",
  **Then** I see a form-level error (not field-level): *"Invalid email or password."* Neither field is cleared.

- **Given** I enter an email that is not registered,
  **When** I click "Log In",
  **Then** I see: *"Invalid email or password."* (no hint that the email is unregistered, for security).

- **Given** I leave the Email or Password field blank,
  **When** I click "Log In",
  **Then** the blank field(s) show: *"This field is required."* The form is not submitted.

- **Given** I have previously logged in and a valid session exists (JWT refresh token in cookie),
  **When** I open a new browser tab and navigate to `/login`,
  **Then** I am automatically redirected to `/dashboard` without needing to re-enter credentials.

- **Given** the login API request fails due to a server error (5xx),
  **When** the error occurs,
  **Then** a toast notification shows: *"Something went wrong. Please try again."* and the form remains fillable.

---

### 2.3 Logout

**User Story:** As a logged-in user, I want to log out so that my session is securely ended.

**Acceptance Criteria:**

- **Given** I am logged in and I click the **"Log out"** option in the user menu (top-right avatar),
  **When** the logout action completes,
  **Then** my session tokens are invalidated on the server, my local session is cleared, and I am redirected to `/login`.

- **Given** I am logged out and I try to access a protected URL (e.g., `/dashboard`),
  **When** the page loads,
  **Then** I am redirected to `/login?redirect=/dashboard`.

---

### 2.4 Session Persistence

**Acceptance Criteria:**

- **Given** I am logged in,
  **When** I close the browser tab and reopen it,
  **Then** I remain logged in and my session is valid (session persisted via secure, HttpOnly refresh token cookie).

- **Given** my access token has expired but my refresh token is still valid,
  **When** I make any authenticated API request,
  **Then** a new access token is silently obtained and my request completes successfully without prompting me to log in again.

- **Given** both my access token and refresh token have expired,
  **When** I attempt to access a protected page,
  **Then** I am redirected to `/login`.

---

## 3. Dashboard

**User Story:** As a Member, I want a central dashboard so that I can quickly see and navigate all boards I have access to.

**Interaction Flow:**

1. After login, user arrives at `/dashboard`.
2. Dashboard displays boards the user owns or is a member of, grouped by ownership (My Boards / Shared With Me).
3. Each board is represented as a card showing: board name, background color, and member count.
4. User can click a board card to navigate to that board.
5. User can click **"+ New Board"** (always visible in the board grid) to create a board.

**Acceptance Criteria:**

- **Given** I am logged in and have at least one board,
  **When** I navigate to `/dashboard`,
  **Then** I see all boards I own listed under **"My Boards"** and all boards I was invited to listed under **"Shared With Me"**, sorted by most recently updated.

- **Given** I am logged in and have no boards,
  **When** I navigate to `/dashboard`,
  **Then** I see an empty state illustration with the text *"You have no boards yet"* and a prominent **"Create your first board"** button.

- **Given** I am on the dashboard,
  **When** I click a board card,
  **Then** I am navigated to `/board/:boardId`.

- **Given** I am on the dashboard,
  **When** I click **"+ New Board"**,
  **Then** a **Create Board modal** opens (see Section 4.1).

- **Given** I am on the dashboard and another user invites me to a new board,
  **When** the invitation is accepted (or auto-accepted in v1),
  **Then** the new shared board appears in my dashboard under **"Shared With Me"** without a page refresh.

- **Given** I am viewing the dashboard,
  **When** a board I own is deleted by me,
  **Then** it is removed from the dashboard in real time.

---

## 4. Boards

### 4.1 Create a Board

**User Story:** As a Member, I want to create a new board so that I can organize a project.

**Interaction Flow:**

1. User clicks **"+ New Board"** on dashboard or **"+ Create new board"** in sidebar.
2. A **Create Board Modal** opens with:
   - **Board Name** text input (required, max 100 characters).
   - **Background Color** picker (6 preset colors; default is a blue tone).
3. User enters a name, optionally picks a color, and clicks **"Create Board"**.
4. On success: modal closes, user is navigated to the new board at `/board/:boardId`.

**Acceptance Criteria:**

- **Given** the Create Board Modal is open,
  **When** I enter a board name (1–100 characters) and click "Create Board",
  **Then** the board is created with me as Board Admin and I am navigated to `/board/:boardId`.

- **Given** I leave the Board Name field blank,
  **When** I click "Create Board",
  **Then** the Board Name field shows: *"Board name is required."* and the board is not created.

- **Given** I type a board name longer than 100 characters,
  **When** I type,
  **Then** the input stops accepting characters at 100 and a character counter shows `100/100`.

- **Given** the modal is open,
  **When** I press **Escape** or click outside the modal,
  **Then** the modal closes without creating a board.

---

### 4.2 View a Board

**User Story:** As a Member, I want to open a board and see all its lists and cards so that I can work on my project.

**Acceptance Criteria:**

- **Given** I navigate to `/board/:boardId` for a board I have access to,
  **When** the page loads,
  **Then** I see the board name in the header, all lists displayed horizontally in their saved order, and each list's cards displayed vertically in their saved order.

- **Given** I navigate to `/board/:boardId` for a board I do not have access to,
  **When** the page loads,
  **Then** I am shown a **"Board Not Found or Access Denied"** message and a link back to my dashboard.

- **Given** the board has more lists than fit the viewport width,
  **When** I view the board,
  **Then** the list container is horizontally scrollable and new lists can be added by scrolling right.

---

### 4.3 Board Settings & Rename

**User Story:** As a Board Admin, I want to manage board settings so that I can control the board's name, background, and members.

**Acceptance Criteria:**

- **Given** I am a Board Admin and I click the board name in the header,
  **When** I edit it inline and press Enter,
  **Then** the board name is updated and reflected immediately for all users viewing the board.

- **Given** I am a Member (not admin) and I click the board name,
  **When** I attempt to edit,
  **Then** the field is read-only and no edit action occurs.

- **Given** I am a Board Admin and I open **Board Settings**,
  **When** the settings panel opens,
  **Then** I can see: board name, background color picker, member list, and danger zone (Delete Board).

---

### 4.4 Invite Members to a Board

**User Story:** As a Board Admin, I want to invite registered users to my board by email so that we can collaborate.

**Interaction Flow:**

1. Board Admin opens Board Settings → Members tab.
2. Enters a registered user's email in the invite input.
3. Clicks **"Invite"**.
4. On success: user is added to the board immediately.
5. On failure: inline error shown.

**Acceptance Criteria:**

- **Given** I am a Board Admin and I enter a valid email of a registered user,
  **When** I click "Invite",
  **Then** that user is added as a **Member** of the board, their name/avatar appears in the members list, and they see the board on their dashboard immediately.

- **Given** I enter an email that has no registered account,
  **When** I click "Invite",
  **Then** I see: *"No account found with that email."*

- **Given** I enter an email of a user who is already a member of the board,
  **When** I click "Invite",
  **Then** I see: *"This user is already a member of the board."*

- **Given** I am a Board Admin and I click **"Remove"** next to a member's name,
  **When** I confirm in the dialog,
  **Then** that member loses access to the board immediately and it disappears from their dashboard.

---

### 4.5 Delete a Board

**User Story:** As a Board Admin, I want to permanently delete a board so that I can remove projects I no longer need.

**Acceptance Criteria:**

- **Given** I am a Board Admin and I click **"Delete Board"** in Board Settings,
  **When** a confirmation dialog appears saying *"Are you sure you want to delete '[Board Name]'? This cannot be undone."*,
  **And** I type the board name to confirm and click **"Delete"**,
  **Then** the board, all its lists, and all its cards are permanently deleted and I am redirected to `/dashboard`.

- **Given** the confirmation dialog is open,
  **When** I click **"Cancel"**,
  **Then** the dialog closes and the board is not deleted.

- **Given** I am a Member (not Board Admin),
  **When** I view Board Settings,
  **Then** the "Delete Board" option is not visible.

---

## 5. Lists

### 5.1 Create a List

**User Story:** As a Member, I want to add lists to a board so that I can define columns for my workflow.

**Interaction Flow:**

1. Member clicks **"+ Add a list"** (appears at the right end of the list row).
2. An inline text input appears in place of the button.
3. Member types the list name and presses **Enter** or clicks the **✓ Add List** button.
4. List is created and added to the rightmost position.

**Acceptance Criteria:**

- **Given** I click "+ Add a list",
  **When** I type a list name (1–100 characters) and press Enter,
  **Then** the new list is created at the rightmost position on the board and is immediately visible to all board members.

- **Given** the inline input is open and I press **Escape**,
  **When** Escape is pressed,
  **Then** the input is dismissed without creating a list.

- **Given** I submit an empty list name,
  **When** I press Enter,
  **Then** no list is created and the input remains open and focused.

---

### 5.2 Rename a List

**User Story:** As a Member, I want to rename a list so that I can update its label.

**Acceptance Criteria:**

- **Given** I click on a list's title text,
  **When** the title becomes an editable inline input,
  **And** I type a new name and press Enter or click outside the input,
  **Then** the new name is saved and visible to all board members in real time.

- **Given** I clear the list name and press Enter,
  **When** the save attempt is made,
  **Then** the original name is restored and a tooltip shows: *"List name cannot be empty."*

---

### 5.3 Reorder Lists (Drag & Drop)

**User Story:** As a Member, I want to drag lists to reorder them so that my workflow columns are in the right sequence.

**Acceptance Criteria:**

- **Given** I click and hold a list's drag handle,
  **When** I drag the list horizontally and release it at a new position,
  **Then** the list moves to its new position immediately (optimistic UI), the order is persisted, and all other board members see the new order in real time.

- **Given** I am dragging a list,
  **When** I press **Escape**,
  **Then** the drag is cancelled and the list returns to its original position.

---

### 5.4 Delete a List

**User Story:** As a Member, I want to delete a list so that I can remove workflow columns I no longer need.

**Acceptance Criteria:**

- **Given** I open a list's overflow menu (⋯ icon) and click **"Delete List"**,
  **When** a confirmation dialog shows: *"Delete '[List Name]'? All cards in this list will also be deleted."*,
  **And** I click **"Delete"**,
  **Then** the list and all its cards are removed from the board for all users in real time.

- **Given** the confirmation dialog is open,
  **When** I click "Cancel",
  **Then** the dialog closes and the list is not deleted.

---

### 5.5 Mark a List as "Done" List

**User Story:** As a Board Admin, I want to designate which list represents completion so that the progress bar reflects the correct metric.

**Acceptance Criteria:**

- **Given** I am a Board Admin and I open a list's overflow menu,
  **When** I click **"Mark as Done List"**,
  **Then** the list receives a distinct visual indicator (e.g., a green checkmark badge on the list header) and the board's progress bar recalculates using this list as the "Done" reference.

- **Given** a "Done" list is already designated and I mark a different list as "Done",
  **When** I confirm,
  **Then** the previous "Done" list loses its designation and the new list becomes the "Done" list.

- **Given** no list is explicitly marked as "Done",
  **When** the board renders,
  **Then** the rightmost list is used as the default "Done" list for progress calculation.

---

## 6. Cards

### 6.1 Create a Card

**User Story:** As a Member, I want to add cards to a list so that I can track individual tasks.

**Interaction Flow:**

1. Member clicks **"+ Add a card"** at the bottom of a list.
2. An inline text input appears.
3. Member types the card title and presses **Enter** (creates card and keeps input open for another) or clicks **"Add Card"** button.
4. Member presses **Escape** to close the input.

**Acceptance Criteria:**

- **Given** I click "+ Add a card" in a list,
  **When** I type a card title and press Enter,
  **Then** the card is created at the bottom of that list, is immediately visible to all board members, and the input remains open for me to add another card.

- **Given** the card creation input is open,
  **When** I press Escape,
  **Then** the input is dismissed without creating a card.

- **Given** I submit an empty card title,
  **When** I press Enter,
  **Then** no card is created and the input remains open.

- **Given** I type a card title longer than 200 characters,
  **When** I type,
  **Then** the input stops accepting characters at 200 and a character counter shows `200/200`.

---

### 6.2 Open & Edit a Card

**User Story:** As a Member, I want to open a card and edit its details so that I can provide full context for a task.

**Interaction Flow:**

1. Member clicks a card.
2. **Card Detail Modal** opens, overlaying the board.
3. Modal contains: Title (editable inline), Description (markdown editor), Due Date (date picker), Labels (color tags), Assignees (member picker), and Delete button.
4. All changes auto-save on blur / input change.
5. Member closes modal by pressing **Escape**, clicking **✕**, or clicking outside the modal.

**Acceptance Criteria:**

- **Given** I click on a card,
  **When** the Card Detail Modal opens,
  **Then** I see the card's current title, description, due date, labels, and assigned members.

- **Given** the Card Detail Modal is open,
  **When** I edit the title and click outside the title field,
  **Then** the new title is saved immediately and reflected on the board card for all members.

- **Given** I edit the description (markdown supported),
  **When** I click outside the description editor,
  **Then** the description is saved and a rendered preview is shown.

- **Given** I pick a due date from the date picker,
  **When** I select a date,
  **Then** the due date is saved and shown on the card thumbnail on the board.

- **Given** I clear the due date,
  **When** I remove the date and confirm,
  **Then** no due date is shown on the card.

- **Given** I select a label color from the label picker,
  **When** the selection is made,
  **Then** the label appears as a colored band on the card thumbnail.

---

### 6.3 Assign Members to a Card

**User Story:** As a Member, I want to assign board members to a card so that accountability is clear.

**Acceptance Criteria:**

- **Given** the Card Detail Modal is open and I click **"Members"**,
  **When** a dropdown of board members appears,
  **And** I click a member's name,
  **Then** that member is assigned to the card, their avatar appears on the card thumbnail, and they receive an in-app notification badge on the dashboard.

- **Given** a member is already assigned to a card and I click their name in the Members dropdown,
  **When** I click to toggle them off,
  **Then** they are removed from the card and their avatar is removed from the thumbnail.

- **Given** I am viewing a board,
  **When** I look at a card thumbnail,
  **Then** I can see up to 3 assignee avatars stacked; if more than 3, a **"+N"** overflow avatar is shown.

---

### 6.4 Move Cards (Drag & Drop)

**User Story:** As a Member, I want to drag cards between lists and within the same list so that I can update their status and priority.

**Acceptance Criteria:**

- **Given** I click and drag a card to a different list,
  **When** I release it at a position in the target list,
  **Then** the card moves to that list at the dropped position (optimistic UI), the move is persisted, and all board members see the updated board in real time.

- **Given** I drag a card to a different vertical position within the same list,
  **When** I release it,
  **Then** the card's position within the list is updated and persisted for all members.

- **Given** I am dragging a card and the drag fails (e.g., network error),
  **When** the error is returned,
  **Then** the card snaps back to its original position and an error toast shows: *"Failed to move card. Please try again."*

- **Given** I am dragging a card,
  **When** I hover over a list,
  **Then** a drop zone placeholder (ghost card) shows where the card will be placed upon release.

---

### 6.5 Delete a Card

**User Story:** As a Member, I want to delete a card so that I can remove tasks that are no longer relevant.

**Acceptance Criteria:**

- **Given** the Card Detail Modal is open and I click **"Delete Card"**,
  **When** a confirmation dialog asks: *"Delete this card? This cannot be undone."*,
  **And** I click **"Delete"**,
  **Then** the card is permanently removed from the list for all users in real time and the modal closes.

- **Given** the confirmation dialog is open,
  **When** I click "Cancel",
  **Then** the dialog closes, the modal remains open, and the card is not deleted.

---

## 7. Real-Time Collaboration & Presence

### 7.1 Live Board Updates

**User Story:** As a Member, I want all board changes made by collaborators to appear on my screen instantly so that we don't overwrite each other's work.

**Acceptance Criteria:**

- **Given** User A and User B both have the same board open,
  **When** User A creates a new list,
  **Then** User B sees the new list appear on their board within ≤1 second without refreshing the page.

- **Given** User A moves a card from List 1 to List 2,
  **When** the move is saved,
  **Then** User B's board reflects the card in List 2 within ≤1 second.

- **Given** User A renames a list,
  **When** the rename is saved,
  **Then** User B sees the updated list name within ≤1 second.

- **Given** User A deletes a card,
  **When** the deletion is confirmed,
  **Then** User B's board removes the card from the list within ≤1 second.

- **Given** User A deletes a list,
  **When** the deletion is confirmed,
  **Then** User B's board removes the entire list (and its cards) within ≤1 second.

---

### 7.2 Active Users Indicator

**User Story:** As a Member, I want to see who else is currently viewing the board so that I know who I'm collaborating with in real time.

**Acceptance Criteria:**

- **Given** I am viewing a board,
  **When** another user opens the same board,
  **Then** their avatar appears in the **"Active Users" bar** in the top-right of the board header within ≤2 seconds.

- **Given** User B is shown in my Active Users bar,
  **When** User B navigates away from the board or closes the tab,
  **Then** User B's avatar is removed from my Active Users bar within ≤5 seconds.

- **Given** more than 5 users are active on the board,
  **When** the bar renders,
  **Then** the first 4 avatars are shown and a **"+N more"** indicator shows the remaining count. Hovering over it shows a tooltip list of all active users.

- **Given** I hover over an active user's avatar,
  **When** the tooltip appears,
  **Then** it shows their full name and the time they joined the board session (e.g., *"Jane Doe — active 3 min ago"*).

---

### 7.3 Live Cursor / Card Interaction Indicator

**User Story:** As a Member, I want to see when another user is interacting with a card so that I don't edit the same card simultaneously.

**Acceptance Criteria:**

- **Given** User A is dragging a card,
  **When** User B watches the board,
  **Then** User B sees a visual indicator on that card: a colored border matching User A's avatar color and a small avatar badge on the card corner.

- **Given** User A opens a card's detail modal,
  **When** User B views the board,
  **Then** that card displays a **"Being edited"** indicator (e.g., a pulsing border + avatar badge).

- **Given** User A closes the card detail modal or finishes dragging,
  **When** their interaction ends,
  **Then** the interaction indicator is removed from the card within ≤2 seconds.

---

## 8. Progress Tracking

### 8.1 Board-Level Progress Bar

**User Story:** As a Member, I want to see a progress bar on the board so that I can understand overall project completion at a glance.

**Acceptance Criteria:**

- **Given** I am viewing a board that has at least one list and one card,
  **When** the board loads,
  **Then** a **progress bar** is visible in the board header showing the percentage of cards in the "Done" list out of total cards. Example: if 3 of 10 cards are in the Done list, the bar shows **30%** and the label *"3 / 10 cards done"*.

- **Given** a card is moved into the "Done" list,
  **When** the move is saved,
  **Then** the progress bar updates in real time for all board members.

- **Given** a card is moved out of the "Done" list,
  **When** the move is saved,
  **Then** the progress bar decreases in real time for all board members.

- **Given** the board has no cards,
  **When** the board renders,
  **Then** the progress bar shows **0%** and the label *"No cards yet"*.

- **Given** all cards are in the "Done" list,
  **When** the board renders,
  **Then** the progress bar shows **100%** and displays a celebratory visual (e.g., confetti animation on transition to 100%).

---

### 8.2 List Card Count Badge

**User Story:** As a Member, I want to see how many cards are in each list so that I can assess workload per column.

**Acceptance Criteria:**

- **Given** I am viewing a board,
  **When** a list has one or more cards,
  **Then** the list header displays a badge showing the card count (e.g., **"4 cards"**).

- **Given** a card is added to or removed from a list,
  **When** the change is made,
  **Then** the list's card count badge updates immediately for all users.

- **Given** a list has zero cards,
  **When** the list renders,
  **Then** the badge shows **"0 cards"** (not hidden, so empty lists are clearly identifiable).

---

### 8.3 Due Date Badges on Cards

**User Story:** As a Member, I want to see at a glance which cards are due soon or overdue so that I can prioritize work.

**Acceptance Criteria:**

- **Given** a card has a due date set and the due date is more than 24 hours away,
  **When** the card renders,
  **Then** the due date is displayed in neutral text (e.g., gray, formatted as *"Mar 28"*).

- **Given** a card has a due date that is within the next 24 hours and the card is NOT in the "Done" list,
  **When** the card renders,
  **Then** the card displays an **orange "Due Soon" badge**.

- **Given** a card's due date has passed and the card is NOT in the "Done" list,
  **When** the board renders,
  **Then** the card displays a **red "Overdue" badge**.

- **Given** a card is in the "Done" list regardless of its due date,
  **When** the card renders,
  **Then** no "Due Soon" or "Overdue" badge is shown; the due date is displayed with a strikethrough or green checkmark to indicate completion.

---

### 8.4 Per-Member Assignment Summary

**User Story:** As a Member, I want to see a sidebar summary of how many cards are assigned to each board member so that workload is visible.

**Acceptance Criteria:**

- **Given** I am viewing a board with multiple members,
  **When** I open the **Board Sidebar** (via a panel icon or board header),
  **Then** I see a **"Members"** section listing each member with their avatar, name, and the count of cards assigned to them (e.g., *"Jane Doe — 5 cards"*).

- **Given** a card is assigned to or unassigned from a member,
  **When** the change is saved,
  **Then** the Board Sidebar's member assignment count updates in real time for all board members.

- **Given** a member has no cards assigned,
  **When** the sidebar renders,
  **Then** their count shows *"0 cards"* and they are still listed (to indicate they are on the board).

---

## 9. Navigation & Routing

| Route | Auth Required | Component Rendered |
|---|---|---|
| `/` | No | Landing page with Log In / Register CTAs |
| `/login` | No (redirect to `/dashboard` if authed) | Login page |
| `/register` | No (redirect to `/dashboard` if authed) | Registration page |
| `/dashboard` | Yes | User dashboard with all boards |
| `/board/:boardId` | Yes + board membership | Board view |
| `*` (catch-all) | No | 404 Not Found page with link to dashboard |

**Acceptance Criteria:**

- **Given** I am not authenticated and I navigate to `/dashboard` or `/board/:id`,
  **When** the route resolves,
  **Then** I am redirected to `/login?redirect=<original-path>`.

- **Given** I am authenticated and I navigate to `/login` or `/register`,
  **When** the route resolves,
  **Then** I am redirected to `/dashboard`.

- **Given** I navigate to any unknown URL,
  **When** the route resolves,
  **Then** I see a **404 page** with a **"Go to Dashboard"** button.

---

## 10. Global UI Behaviors

### 10.1 Optimistic Updates

- All create, update, move, and delete operations update the UI **immediately** before the server confirms.
- If the server returns an error, the UI **rolls back** to the previous state and shows an error toast.

### 10.2 Toast Notifications

A global toast system handles transient feedback:

| Event | Toast Type | Message |
|---|---|---|
| Board created | Success | *"Board created!"* |
| Board deleted | Info | *"Board deleted."* |
| Member invited | Success | *"[Name] has been added to the board."* |
| Card move failed | Error | *"Failed to move card. Please try again."* |
| Network offline | Warning | *"You are offline. Changes may not be saved."* |
| Session expired | Warning | *"Your session has expired. Please log in again."* |

- Toasts auto-dismiss after **4 seconds**.
- Error toasts require manual dismissal (click ✕) or auto-dismiss after **8 seconds**.
- Multiple toasts stack vertically in the bottom-right corner.

### 10.3 Loading States

- **Full-page load:** A skeleton screen (not a spinner) is shown while the board data is fetched.
- **Inline actions** (card create, rename, etc.): a subtle loading indicator (spinner on the button) while awaiting server confirmation.
- **Drag & Drop:** No loading indicator; use optimistic UI.

### 10.4 Keyboard Accessibility

| Key | Action |
|---|---|
| `Tab` | Navigate between interactive elements |
| `Enter` / `Space` | Activate focused button or link |
| `Escape` | Close open modal / dismiss inline editor |
| `Enter` (in card title input) | Save card and open new card input |

---

## 11. Notifications

### 11.1 In-App Notification Badge

**Acceptance Criteria:**

- **Given** I am on the dashboard and another user assigns me to a card,
  **When** the assignment is saved,
  **Then** a notification badge (red dot with count) appears on my user avatar in the top navigation bar.

- **Given** I click the notification bell icon,
  **When** the notification dropdown opens,
  **Then** I see a list of recent notifications with: the board name, card title, the user who performed the action, and a relative timestamp (e.g., *"Jane assigned you to 'Fix login bug' in Project Alpha — 2 min ago"*).

- **Given** I click a notification,
  **When** I click it,
  **Then** I am navigated to the relevant board and the card detail modal for the mentioned card opens automatically, and the notification is marked as read.

- **Given** all notifications are read,
  **When** I view the notification bell,
  **Then** no badge is shown.

---

## 12. Error States & Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Board is deleted while I'm viewing it | I see a full-page overlay: *"This board has been deleted by the admin."* with a "Go to Dashboard" button. |
| I am removed from a board while viewing it | I see a full-page overlay: *"You have been removed from this board."* with a "Go to Dashboard" button. |
| WebSocket connection is lost | A persistent yellow banner: *"Connection lost. Trying to reconnect…"* is shown. Board interactions are disabled until reconnection. Upon reconnection, the board state is re-synced and the banner dismisses. |
| Two users simultaneously rename the same list | Last-write-wins semantics. The final confirmed name is shown to all users. No error is shown to either user. |
| Two users simultaneously move the same card | Last-write-wins. The card ends up in the position of the last accepted request. The other user's board syncs to the correct state via the real-time event. |
| API request times out (>10 seconds) | Optimistic update is rolled back and an error toast is shown. |
| User tries to create more than 50 lists on a board | An inline error is shown: *"Boards are limited to 50 lists."* The add list input is hidden. |
| User tries to create more than 500 cards in a single list | An inline error is shown: *"Lists are limited to 500 cards."* The add card input is hidden. |

---

*End of Functional Spec v1.0*
