# UI Spec: trello-clone-app

**Version:** 1.0
**Date:** 2026-03-23
**Status:** Draft
**Depends on:** [product.md](./product.md) · [functional.md](./functional.md) · [technical.md](./technical.md)

---

## Table of Contents

1. [Design System](#1-design-system)
2. [Layout & Navigation Shell](#2-layout--navigation-shell)
3. [Pages](#3-pages)
   - 3.1 [Landing Page](#31-landing-page)
   - 3.2 [Login Page](#32-login-page)
   - 3.3 [Registration Page](#33-registration-page)
   - 3.4 [Dashboard Page](#34-dashboard-page)
   - 3.5 [Board View Page](#35-board-view-page)
   - 3.6 [404 Page](#36-404-page)
4. [Components](#4-components)
   - 4.1 [Top Navigation Bar](#41-top-navigation-bar)
   - 4.2 [Board Header](#42-board-header)
   - 4.3 [Board Sidebar](#43-board-sidebar)
   - 4.4 [List Column](#44-list-column)
   - 4.5 [Card Thumbnail](#45-card-thumbnail)
   - 4.6 [Card Detail Modal](#46-card-detail-modal)
   - 4.7 [Create Board Modal](#47-create-board-modal)
   - 4.8 [Board Settings Panel](#48-board-settings-panel)
   - 4.9 [Active Users Bar](#49-active-users-bar)
   - 4.10 [Progress Bar](#410-progress-bar)
   - 4.11 [Toast Notifications](#411-toast-notifications)
   - 4.12 [Confirmation Dialog](#412-confirmation-dialog)
   - 4.13 [Notification Dropdown](#413-notification-dropdown)
   - 4.14 [Avatar & User Menu](#414-avatar--user-menu)
5. [Interaction Patterns](#5-interaction-patterns)
   - 5.1 [Drag & Drop](#51-drag--drop)
   - 5.2 [Inline Editing](#52-inline-editing)
   - 5.3 [Optimistic UI & Rollback](#53-optimistic-ui--rollback)
   - 5.4 [Real-Time Presence Indicators](#54-real-time-presence-indicators)
6. [Responsive Design](#6-responsive-design)
7. [Accessibility](#7-accessibility)
8. [Animation & Transitions](#8-animation--transitions)
9. [Error & Empty States](#9-error--empty-states)

---

## 1. Design System

### 1.1 Color Palette

| Token | Hex | Usage |
|---|---|---|
| `color-primary` | `#0052CC` | Primary buttons, links, active states |
| `color-primary-hover` | `#0065FF` | Primary button hover |
| `color-primary-light` | `#DEEBFF` | Selected item backgrounds, focus rings |
| `color-danger` | `#DE350B` | Destructive buttons, error toasts, overdue badges |
| `color-danger-hover` | `#FF5630` | Destructive button hover |
| `color-warning` | `#FF8B00` | Warning toasts, "Due Soon" badges |
| `color-success` | `#00875A` | Success toasts, "Done" list indicator, 100% progress |
| `color-info` | `#0065FF` | Info toasts, informational badges |
| `color-neutral-900` | `#172B4D` | Primary text, headings |
| `color-neutral-700` | `#344563` | Secondary text, list titles |
| `color-neutral-500` | `#5E6C84` | Placeholder text, meta text, card counts |
| `color-neutral-300` | `#C1C7D0` | Borders, dividers, disabled states |
| `color-neutral-100` | `#F4F5F7` | Page background, hover backgrounds |
| `color-neutral-0` | `#FFFFFF` | Card surfaces, modal backgrounds |
| `color-board-bg-1` | `#0052CC` | Board background preset — Blue |
| `color-board-bg-2` | `#00875A` | Board background preset — Green |
| `color-board-bg-3` | `#6554C0` | Board background preset — Purple |
| `color-board-bg-4` | `#FF5630` | Board background preset — Red |
| `color-board-bg-5` | `#FF8B00` | Board background preset — Orange |
| `color-board-bg-6` | `#253858` | Board background preset — Dark Navy |

**Label Colors (for card labels):**

| Token | Hex | Label Name |
|---|---|---|
| `label-green` | `#79F2C0` | Green |
| `label-yellow` | `#F8E6A0` | Yellow |
| `label-orange` | `#FFD2CC` | Orange |
| `label-red` | `#FFBDAD` | Red |
| `label-purple` | `#EAE6FF` | Purple |
| `label-blue` | `#CCE0FF` | Blue |

---

### 1.2 Typography

**Font Family:** `Inter`, sans-serif (system fallback: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)

| Scale | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `text-xs` | 11px | 400 | 16px | Timestamps, meta labels, character counters |
| `text-sm` | 13px | 400 | 20px | Card titles, form helper text |
| `text-sm-medium` | 13px | 500 | 20px | Badge text, button labels (sm) |
| `text-base` | 14px | 400 | 20px | Body text, descriptions |
| `text-base-medium` | 14px | 500 | 20px | List headers, sidebar labels |
| `text-base-bold` | 14px | 700 | 20px | Form labels |
| `text-lg` | 16px | 600 | 24px | Modal titles, card detail title |
| `text-xl` | 20px | 700 | 28px | Board name, page headings |
| `text-2xl` | 24px | 700 | 32px | Landing page headline |

---

### 1.3 Spacing

Uses an 8px base grid. Common tokens:

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Tight padding, icon gaps |
| `space-2` | 8px | Inner card padding, label spacing |
| `space-3` | 12px | Button padding (vertical), form field gaps |
| `space-4` | 16px | Card thumbnail padding, list header padding |
| `space-5` | 20px | Section gaps |
| `space-6` | 24px | Modal padding, panel padding |
| `space-8` | 32px | Large section spacing |
| `space-10` | 40px | Page-level padding |

---

### 1.4 Border Radius

| Token | Value | Usage |
|---|---|---|
| `radius-sm` | 3px | Badges, labels, small chips |
| `radius-md` | 6px | Cards, inputs, buttons |
| `radius-lg` | 8px | Modals, panels, dropdowns |
| `radius-xl` | 12px | Board color swatches, large buttons |
| `radius-full` | 9999px | Avatars, pill badges |

---

### 1.5 Elevation (Shadows)

| Token | Value | Usage |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgba(9,30,66,.08)` | Card thumbnails at rest |
| `shadow-md` | `0 4px 8px rgba(9,30,66,.15)` | Dropdowns, popovers |
| `shadow-lg` | `0 8px 24px rgba(9,30,66,.2)` | Modals |
| `shadow-dragging` | `0 16px 32px rgba(9,30,66,.3)` | Card/list while being dragged |

---

### 1.6 Core UI Components (Primitives)

#### Button

| Variant | Resting Style | Hover | Disabled |
|---|---|---|---|
| **Primary** | `bg-primary`, white text, `radius-md`, `h-32px`, `px-12px` | `bg-primary-hover` | 50% opacity, `cursor-not-allowed` |
| **Secondary** | `bg-neutral-100`, `color-neutral-700`, border `neutral-300` | `bg-neutral-100` darker | Same |
| **Danger** | `bg-danger`, white text | `bg-danger-hover` | 50% opacity |
| **Ghost** | Transparent, `color-primary` | `bg-primary-light` | 50% opacity |
| **Icon** | Transparent, icon only, `32×32px` | `bg-neutral-100` rounded | 50% opacity |

#### Input / Textarea

- Height: 32px (single-line), auto-height (textarea)
- Padding: `8px 12px`
- Border: `1px solid color-neutral-300`; focus: `2px solid color-primary`, no outline
- Error state: `1px solid color-danger`; red helper text below
- Placeholder: `color-neutral-500`
- Border radius: `radius-md`

#### Avatar

- Sizes: `sm` (24px), `md` (32px), `lg` (40px)
- Shape: `radius-full`
- Shows user initials (2 chars) as fallback on image load error
- Each user gets a deterministic background color from a palette of 8 colors based on their user ID

---

## 2. Layout & Navigation Shell

### 2.1 Global Shell Structure

```
┌──────────────────────────────────────────────────┐
│  Top Navigation Bar (fixed, 48px height)         │
├──────────────────────────────────────────────────┤
│                                                  │
│  Page Content Area (flex-1, scrollable)          │
│                                                  │
└──────────────────────────────────────────────────┘
```

- The **Top Navigation Bar** is present on all authenticated pages.
- Pages without authentication (Landing, Login, Register) have a minimal header (logo + auth CTAs only).
- The **Board View** extends the shell with a board-specific header below the global nav.

---

## 3. Pages

### 3.1 Landing Page

**Route:** `/`
**Auth:** Not required

**Layout:**
```
┌─────────────────────────────────────────────┐
│  Logo (left)          Log In | Register (right) │  ← Minimal Header (64px)
├─────────────────────────────────────────────┤
│                                             │
│         Hero Section (centered)             │
│   [Illustration / Screenshot mockup]        │
│   H1: "Collaborate. Organize. Ship."        │
│   Subtext (1–2 sentences product summary)   │
│   [Get Started Free]   [Log In]             │
│                                             │
├─────────────────────────────────────────────┤
│         Features Section (3-column grid)    │
│  🗂 Kanban Boards  ·  👥 Real-time  ·  📊 Progress │
│                                             │
└─────────────────────────────────────────────┘
```

**Specifications:**
- Background: `color-neutral-0`; Hero section background: a subtle gradient using `color-board-bg-1` at 10% opacity
- H1 uses `text-2xl`, centered
- CTA "Get Started Free" → Primary button → navigates to `/register`
- "Log In" → Ghost button → navigates to `/login`
- Features section cards: icon + heading + one-sentence description, border `1px solid color-neutral-300`, `radius-lg`, `padding: space-6`

---

### 3.2 Login Page

**Route:** `/login`
**Auth:** Redirect to `/dashboard` if already authenticated

**Layout:**
```
┌──────────────────────────────────────────┐
│  Minimal Header: Logo centered           │
├──────────────────────────────────────────┤
│                                          │
│   ┌──────────────────────────────────┐   │
│   │  Card: "Log in to your account"  │   │
│   │                                  │   │
│   │  [Email input]                   │   │
│   │  [Password input]                │   │
│   │  [Log In button — full width]    │   │
│   │                                  │   │
│   │  ─── Form-level error (if any) ───   │
│   │                                  │   │
│   │  "Don't have an account? Register"   │
│   └──────────────────────────────────┘   │
│                                          │
└──────────────────────────────────────────┘
```

**Specifications:**
- Page background: `color-neutral-100`
- Form card: `color-neutral-0`, `shadow-lg`, `radius-lg`, `padding: space-8`, max-width `400px`, centered vertically and horizontally
- Title: `text-xl`, `color-neutral-900`, `margin-bottom: space-6`
- Inputs: full-width, `margin-bottom: space-4`; labels above each input using `text-base-bold`
- "Log In" button: Primary variant, full-width, `height: 40px`
- Form-level error: red `color-danger` text, `text-sm`, displayed below the password field and above the button, with a red left border `4px solid color-danger` inside a `color-neutral-100` background pill
- "Register" link: `text-sm`, `color-primary`, centered below the card
- During submission: button shows a spinner (16px, white) and is disabled; inputs are disabled

---

### 3.3 Registration Page

**Route:** `/register`
**Auth:** Redirect to `/dashboard` if already authenticated

**Layout:** Same card-centered structure as Login.

```
Form card title: "Create your account"

Fields (top to bottom):
  1. Full Name        — text input, required
  2. Email            — email input, required
  3. Password         — password input, required (show/hide toggle icon)
  4. Confirm Password — password input, required (show/hide toggle)
  [Create Account — Primary, full-width]
  "Already have an account? Log in"
```

**Specifications:**
- Inline field errors appear **below** each relevant input, using `text-sm`, `color-danger`
- Password strength indicator: a 3-segment bar below the Password field
  - 1 segment red = weak (< 8 chars or no variety)
  - 2 segments yellow = fair
  - 3 segments green = strong (≥ 12 chars, mixed case + number/symbol)
- Show/hide password toggle: eye icon (`20×20px`) right-aligned inside the input; toggles `type="password"` ↔ `type="text"`
- Submit button disabled while any required field is empty or there are validation errors

---

### 3.4 Dashboard Page

**Route:** `/dashboard`
**Auth:** Required

**Layout:**
```
┌──────────────────────────────────────────────────┐
│  [Top Navigation Bar]                            │
├──────────────────────────────────────────────────┤
│  Page content (max-width: 1200px, centered)      │
│                                                  │
│  My Boards                          [+ New Board]│
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────────────┐    │
│  │Board │ │Board │ │Board │ │  + New Board  │    │
│  │Card  │ │Card  │ │Card  │ │  (dashed btn) │    │
│  └──────┘ └──────┘ └──────┘ └──────────────┘    │
│                                                  │
│  Shared With Me                                  │
│  ┌──────┐ ┌──────┐                              │
│  │Board │ │Board │                              │
│  │Card  │ │Card  │                              │
│  └──────┘ └──────┘                              │
└──────────────────────────────────────────────────┘
```

**Board Card (grid item):**
- Size: `200px × 96px` (fixed)
- Background: the board's chosen background color
- Board name: `text-base-medium`, white, positioned bottom-left with `padding: space-3`
- Text shadow: `0 1px 2px rgba(0,0,0,0.4)` for legibility on all board colors
- Member count icon: small group icon + count, bottom-right, white, `text-xs`
- Hover state: a white overlay at 15% opacity + `cursor-pointer`; scale transform `1.02` with `transition: 150ms ease`
- Border radius: `radius-md`
- Shadow: `shadow-sm`

**"+ New Board" button card:**
- Same size `200×96px`
- Border: `2px dashed color-neutral-300`
- Background: `color-neutral-100`
- Centered `+` icon + "New board" text, `color-neutral-500`
- Hover: `bg-neutral-200`, `color-neutral-700`

**Section Headers:**
- "My Boards" / "Shared With Me": `text-base-bold`, `color-neutral-700`, `margin-bottom: space-4`
- "Shared With Me" section only visible if user is a member of at least one other user's board

**Empty State (no boards at all):**
- Centered illustration (SVG, ~120×120px of an empty kanban board)
- Heading: `text-xl`, *"You have no boards yet"*
- Subtext: `text-base`, `color-neutral-500`, *"Create a board to start organizing your work."*
- Button: Primary, "Create your first board" → opens Create Board Modal

---

### 3.5 Board View Page

**Route:** `/board/:boardId`
**Auth:** Required + board membership

**Full-page layout:**
```
┌────────────────────────────────────────────────────────────────────┐
│  [Top Navigation Bar — 48px]                                       │
├────────────────────────────────────────────────────────────────────┤
│  [Board Header — 56px]                                             │
│  Board Name  ·  Progress Bar  ·  Active Users  ·  Settings Icon   │
├────────────────────────────────────────────────────────────────────┤
│  [Board Canvas — fills remaining viewport height]                  │
│  Background: board's chosen color (full-bleed)                    │
│                                                                    │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌───────────────┐        │
│  │ List 1  │  │ List 2  │  │ List 3  │  │ + Add a list  │        │
│  │ ─────── │  │ ─────── │  │ ─────── │  └───────────────┘        │
│  │ Card A  │  │ Card C  │  │         │                            │
│  │ Card B  │  │ Card D  │  │ + Add   │                            │
│  │         │  │         │  │   card  │                            │
│  │ + Add   │  │ + Add   │  └─────────┘                            │
│  │   card  │  │   card  │                                         │
│  └─────────┘  └─────────┘                                         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

**Board Canvas Specifications:**
- Background: solid fill with the board's `backgroundColor`; a semi-transparent dark overlay (`rgba(0,0,0,0.15)`) improves readability of lists
- The list container is a **horizontal flex row**, `overflow-x: auto`, `padding: space-6 space-4`, `height: 100%`, `align-items: flex-start`
- Custom scrollbar: `height: 6px`, `color-neutral-0` at 60% opacity, rounded
- Each list column has `width: 272px`, `flex-shrink: 0`, `margin-right: space-3`
- Skeleton loading state: 3 placeholder list columns with shimmering grey placeholders for cards

---

### 3.6 404 Page

**Route:** `*` (catch-all)

- Centered layout, full viewport height
- Large "404" text in `text-2xl`, `color-neutral-300`
- Heading: "Page not found", `text-xl`
- Subtext: `color-neutral-500`, "The page you're looking for doesn't exist or you don't have permission to view it."
- Button: Primary, "Go to Dashboard" → `/dashboard`

---

## 4. Components

### 4.1 Top Navigation Bar

**Height:** 48px
**Background:** `#0052CC` (deep blue; adapts to white text)

```
┌──────────────────────────────────────────────────────────────────┐
│  [🏠 Logo] [TrelloClone]     [🔔 Notification Bell]  [Avatar ▾]  │
└──────────────────────────────────────────────────────────────────┘
```

**Specifications:**
- Logo: SVG icon `24×24px` + wordmark `text-base-bold` white; clicking navigates to `/dashboard`
- Logo + wordmark: left-aligned, `margin-left: space-4`
- Right-side controls: flex row, `gap: space-2`, `margin-right: space-4`, vertically centered
- **Notification Bell:**
  - Icon button, `32×32px`, white icon on transparent background
  - If there are unread notifications: a red dot badge (`12×12px`) top-right of the bell icon containing the count (capped at "9+")
  - Clicking opens the Notification Dropdown (see §4.13)
- **Avatar:** user's avatar (`md`, 32px); clicking opens the User Menu dropdown (see §4.14)

---

### 4.2 Board Header

**Height:** 56px
**Background:** semi-transparent dark (`rgba(0,0,0,0.35)`) overlaying the board background color
**Text:** white

```
┌──────────────────────────────────────────────────────────────────┐
│  [Board Name ✏]  [██████░░░░ 60% · 6/10 cards]  [👤👤👤+2]  [⚙]  │
└──────────────────────────────────────────────────────────────────┘
```

**Specifications:**
- **Board Name:**
  - `text-xl`, white, left-aligned
  - Board Admins: clicking converts to an inline text input (see §5.2), auto-selects all text, `max-width: 300px`
  - Members (non-admin): read-only, no cursor change on hover
- **Progress Bar:** positioned center-left; see §4.10
- **Active Users Bar:** positioned center-right; see §4.9
- **Settings Icon (`⚙`):** Icon button, 32×32px, white; clicking opens the Board Settings Panel (see §4.8); only visible to Board Admins in full form — Members see a read-only "Board Info" view
- All elements: vertically centered, `padding: 0 space-4`

---

### 4.3 Board Sidebar

**Width:** 320px (slides in from the right)
**Trigger:** Board header settings icon (for Board Admins) or a dedicated "sidebar toggle" chevron

**Sections:**

1. **Board Members**
   - Section title: `text-base-bold`, `color-neutral-700`
   - Each member row: Avatar (`sm` 24px) + Full Name (`text-base`) + Card count badge (`text-sm-medium`, `color-neutral-500`, e.g., *"5 cards"*)
   - Sorted by card count descending
   - If Board Admin: each row has a ✕ remove button (only visible on hover, `color-danger`)
   - "Invite Member" input + button at the bottom of this section

2. **Board Settings** (Board Admin only)
   - Background color picker: 6 color swatches (30×30px circles, `radius-full`, border `2px solid transparent`; selected swatch has `border-color: color-primary`)
   - Board Name input (same as inline, but in the panel for reference)

3. **Danger Zone** (Board Admin only)
   - Red bordered section (`border: 1px solid color-danger`, `radius-md`, `padding: space-4`)
   - "Delete Board" button: Danger variant

**Sidebar Behavior:**
- Appears as a panel sliding from the right edge of the board canvas; the board canvas shrinks to accommodate it
- Close button (`✕`) top-right of the panel
- `transition: width 250ms ease`

---

### 4.4 List Column

**Width:** 272px
**Background:** `rgba(255,255,255,0.92)` (near-white, slightly transparent)
**Border Radius:** `radius-lg`
**Shadow:** `shadow-sm`
**Max Height:** viewport height minus header heights; overflow-y: auto (internal scroll)

```
┌──────────────────────────────────────────────┐
│  [≡ drag handle]  List Title  [4 cards]  [⋯] │  ← List Header (40px)
├──────────────────────────────────────────────┤
│  [Card Thumbnail]                            │
│  [Card Thumbnail]                            │
│  [Card Thumbnail]                            │
│  [Drop Zone Placeholder — dotted border]     │
├──────────────────────────────────────────────┤
│  [+ Add a card]                              │  ← List Footer
└──────────────────────────────────────────────┘
```

**List Header:**
- Height: 40px, `padding: space-2 space-3`
- Drag handle (`≡`): `color-neutral-300`, visible on hover of the list header; `cursor: grab`
- Title: `text-base-medium`, `color-neutral-700`; editable inline on click (see §5.2)
- Card count badge: `text-xs`, `color-neutral-500`, pill shape (`bg-neutral-100`, `radius-full`, `padding: 2px 6px`)
- "Done" list indicator: a green checkmark icon (`✓`, `color-success`, 14px) before the title when this list is designated as the Done list
- Overflow menu (`⋯`): Icon button, visible on hover of the list header; opens a dropdown with:
  - "Rename List" (triggers inline edit)
  - "Mark as Done List" (Board Admin only; checkmark if already marked)
  - Divider
  - "Delete List" (`color-danger`)

**List Footer:**
- `padding: space-2 space-3`
- "+ Add a card" link-style button: `text-sm`, `color-neutral-500`, `+` icon left; hover: `color-neutral-900`, `bg-neutral-100` rounded
- When clicked: footer becomes an inline card creation area (see §5.2)

**"Add a list" column:**
- Same width 272px, `flex-shrink: 0`
- Background: `rgba(255,255,255,0.25)` (more transparent)
- Border: none
- Contains a single "+ Add a list" button (Ghost style) centered; click expands to inline input + "Add List" / ✕ buttons
- Inline input: full-width inside the column, `text-sm`, placeholder "Enter list name…"

---

### 4.5 Card Thumbnail

**Width:** 100% of list (240px inner content)
**Background:** `color-neutral-0`
**Border Radius:** `radius-md`
**Shadow:** `shadow-sm`
**Margin:** `margin-bottom: space-2`
**Padding:** `space-2 space-3`

```
┌──────────────────────────────────────────────┐
│  [Label bar — colored thin strip, 6px tall]  │  (only if labels exist)
│                                              │
│  Card Title text (multi-line ok)             │
│                                              │
│  [📅 Mar 28] [⚠ Due Soon]  [👤👤+1]          │  ← Card Meta Row
└──────────────────────────────────────────────┘
```

**Specifications:**
- **Label bar:** a row of colored pill strips (`height: 6px`, `radius-full`, `min-width: 40px`, `margin-right: 4px`); shown only if ≥1 label assigned
- **Title:** `text-sm`, `color-neutral-900`, `margin: space-2 0`; max 3 lines with ellipsis (`-webkit-line-clamp: 3`)
- **Meta Row:** `display: flex`, `align-items: center`, `gap: space-2`, `margin-top: space-1`
  - Due date chip: `📅` icon + date string (`text-xs`, `color-neutral-500`); color rules:
    - > 24 hours: neutral gray
    - ≤ 24 hours, not done: `color-warning`, orange background `rgba(255,139,0,0.12)`, "Due Soon" text
    - Past & not done: `color-danger`, red background `rgba(222,53,11,0.12)`, "Overdue" text
    - In Done list: `color-success` strikethrough or `✓` prefix, no badge
  - Assignee avatars: stacked with `-8px` left offset; max 3 shown + `+N` overflow chip
- **Hover state:** `shadow-md`; a subtle cursor change to `grab`
- **Drag state:** `shadow-dragging`, `opacity: 0.95`, slight `rotate(2deg)` transform; the original position shows a ghost placeholder (dashed border, same dimensions)
- **Being Edited indicator (real-time):** when another user has the card's detail modal open — colored left border `4px solid [user's avatar color]` + a `16px` avatar badge at the top-right corner of the card
- **Being Dragged by others:** colored border + small avatar badge overlay (same as above)

---

### 4.6 Card Detail Modal

**Trigger:** Clicking a card thumbnail
**Size:** `max-width: 768px`, `min-height: 400px`, centered overlay
**Background:** `color-neutral-0`
**Border Radius:** `radius-lg`
**Shadow:** `shadow-lg`
**Overlay:** `rgba(9,30,66,0.55)` full-viewport backdrop

```
┌──────────────────────────────────────────────────────────────────┐
│  [Card Title — editable h2]                              [✕ Close]│
│  in "[List Name]"                                                │
├──────────────────────────────────────────────────────────────────┤
│  Main Content (left 65%)          │  Sidebar (right 35%)         │
│                                   │                               │
│  📝 Description                   │  ACTIONS                      │
│  [Markdown editor area]           │  [👤 Members]                 │
│                                   │  [🏷 Labels]                  │
│  ─────────────────────────────    │  [📅 Due Date]                │
│  Assignees:                       │  ─────────────────            │
│  [Avatar] [Avatar] [+ Add]        │  DANGER                       │
│                                   │  [🗑 Delete Card]             │
│  Due Date: [Mar 28, 2026]         │                               │
│  Labels: [🟢] [🔵]                │                               │
└──────────────────────────────────────────────────────────────────┘
```

**Field Specifications:**

- **Title (h2):** `text-lg`, `color-neutral-900`; clicking converts to an `<textarea>` (auto-height); saves on blur or `Enter` (Shift+Enter for newline); `min-height: 32px`
- **"in [List Name]":** `text-sm`, `color-neutral-500`, below title; list name is a link that scrolls the list into view when clicked
- **Description:**
  - Label: `text-base-bold`, `color-neutral-700`
  - Idle state: shows rendered markdown preview; clicking the area activates the editor
  - Editor: `<textarea>`, `min-height: 100px`, monospace font for raw markdown; placeholder: *"Add a description… (Markdown supported)"*
  - Save on blur; Cancel button to discard changes
- **Sidebar action buttons:** each is a Secondary variant button, full-width, left-aligned icon + label, `height: 36px`
- **Members picker:** clicking "Members" opens an inline dropdown listing all board members with checkboxes; checking adds them, unchecking removes them; search input at top of dropdown
- **Labels picker:** opens an inline dropdown of 6 label color options; each has a color swatch, name, and checkbox; selected labels show a checkmark on the swatch
- **Due Date picker:** opens a date picker calendar popover; selected date shown formatted; "Remove" link to clear it
- **Delete Card:** Danger button; opens Confirmation Dialog (see §4.12); button at bottom of sidebar
- **Close:** ✕ Icon button top-right; also closes on `Escape` or backdrop click

---

### 4.7 Create Board Modal

**Trigger:** "+ New Board" on dashboard or "+ Create new board"
**Size:** `max-width: 400px`
**Overlay:** same as Card Detail Modal

```
┌─────────────────────────────────────────┐
│  Create new board                  [✕]  │
├─────────────────────────────────────────┤
│  Board Name *                           │
│  [______________________________]       │
│  [error message if any]                 │
│                                         │
│  Background                             │
│  [●] [●] [●] [●] [●] [●]               │
│  (6 color swatches)                     │
│                                         │
│  [Cancel]          [Create Board →]     │
└─────────────────────────────────────────┘
```

**Specifications:**
- Title: `text-lg`, `color-neutral-900`
- Board Name input: auto-focused on open; `maxlength=100`; character counter `XX/100` shown below right when > 80 chars; `text-xs`, `color-neutral-500`
- Color swatches: `32×32px` circles; selected swatch has a white `✓` overlay and `border: 2px solid color-neutral-0`; default selection: first (blue)
- "Create Board" button: Primary, disabled until Board Name has ≥1 character
- "Cancel": Secondary button

---

### 4.8 Board Settings Panel

Described in §4.3 (Board Sidebar). The panel opens by clicking the `⚙` icon in the Board Header. It slides in from the right.

**Invite Member Input:**
```
┌────────────────────────────────────────────┐
│  Email address                             │
│  [__________________________] [Invite →]   │
│  [error message if any]                    │
└────────────────────────────────────────────┘
```
- Input: `type="email"`, placeholder "Enter email address"
- "Invite" button: Primary (small variant), disabled until input is non-empty
- Success: member row added below; success toast shown
- Error: inline error below input (`text-sm`, `color-danger`)

---

### 4.9 Active Users Bar

**Location:** Right side of the Board Header, between the progress bar and the settings icon

```
  [Avatar A] [Avatar B] [Avatar C]  +2
```

**Specifications:**
- Each avatar: `sm` size (28px), `radius-full`, `border: 2px solid rgba(255,255,255,0.8)`
- Stacked with `-8px` left offset
- Max 4 avatars shown; overflow shown as `+N` pill (`text-xs`, white text, `bg-neutral-0` at 25%, `radius-full`)
- Tooltip on hover: full name + *"active X min ago"* (or *"active now"* if < 1 min); dark tooltip (`bg-neutral-900`, white text, `radius-sm`, `padding: 4px 8px`)
- Joining animation: new avatar fades in + slides from right (`transform: translateX(8px)` → `0`, 200ms ease)
- Leaving animation: avatar fades out + shrinks (200ms ease)

---

### 4.10 Progress Bar

**Location:** Board Header, between the Board Name and Active Users Bar
**Width:** `220px` (fixed)

```
[██████████░░░░░░░░░░]  60% · 6/10 cards done
```

**Specifications:**
- Track: `height: 8px`, `radius-full`, `bg-neutral-0` at 30% opacity
- Fill: `radius-full`, color transitions:
  - 0–49%: `color-primary`
  - 50–79%: `color-warning`
  - 80–99%: `color-success` at 80% brightness
  - 100%: `color-success` + confetti animation triggered once on transition
- Percentage label: `text-xs`, white, bold — shows `"X%"` to the right of the bar
- Card count label: `text-xs`, white at 70% opacity — shows `"X / Y cards done"` below the bar
- When board has no cards: bar at 0%, label shows *"No cards yet"*
- Animated fill transition: `transition: width 400ms ease-in-out` when card count changes

**100% Celebration Animation:**
- One-time confetti burst (3-second CSS/canvas animation, 30–40 confetti pieces in board background contrast colors)
- Only triggers when the progress **transitions to** 100% (not on load if already 100%)

---

### 4.11 Toast Notifications

**Position:** Bottom-right corner, `margin: space-4`
**Width:** `320px`
**Stack:** newest toast on top; max 5 visible at once (oldest dismissed first if limit reached)

```
┌─────────────────────────────────────────────┐
│  [✓ icon]  Board created!            [✕]    │  ← Success toast
└─────────────────────────────────────────────┘
```

**Toast Variants:**

| Variant | Left Border Color | Icon | Auto-dismiss |
|---|---|---|---|
| Success | `color-success` | ✓ (green) | 4 seconds |
| Error | `color-danger` | ✕ (red) | 8 seconds (or manual) |
| Warning | `color-warning` | ⚠ (orange) | 6 seconds |
| Info | `color-primary` | ℹ (blue) | 4 seconds |

**Specifications:**
- Background: `color-neutral-0`, `shadow-md`, `radius-md`
- Left border: `4px solid [variant color]`
- Text: `text-sm`, `color-neutral-900`; max 2 lines; no truncation
- ✕ close icon: top-right, always present
- Enter animation: slide in from right + fade in (200ms)
- Exit animation: slide out to right + fade out (150ms)

---

### 4.12 Confirmation Dialog

**Trigger:** Destructive actions (Delete List, Delete Board, Delete Card, Remove Member)
**Size:** `max-width: 400px`, centered
**Overlay:** `rgba(9,30,66,0.55)`

```
┌──────────────────────────────────────────┐
│  Delete "To Do"?                    [✕]  │
│                                          │
│  All cards in this list will also be     │
│  deleted. This cannot be undone.         │
│                                          │
│  [Cancel]         [Delete — Danger btn]  │
└──────────────────────────────────────────┘
```

**Special case — Delete Board:**
- Body includes a text input: "Type the board name to confirm"
- Delete button is disabled until the user types the exact board name
- Matching logic: case-sensitive exact match

**Specifications:**
- Title: `text-lg`, `color-neutral-900`
- Body: `text-base`, `color-neutral-700`
- Button row: right-aligned; Cancel (Secondary) left of Delete/Confirm (Danger)
- Keyboard: `Escape` → Cancel; `Enter` → activates the primary/destructive action only when the confirmation input matches (or no input required)

---

### 4.13 Notification Dropdown

**Trigger:** Clicking the Notification Bell in the Top Nav
**Size:** `width: 380px`, max-height `480px`, `overflow-y: auto`
**Position:** Anchored below the bell icon, right-aligned

```
┌──────────────────────────────────────────────────┐
│  Notifications                   [Mark all read] │
├──────────────────────────────────────────────────┤
│  [Avatar]  Jane assigned you to "Fix login bug"  │
│            in Project Alpha  ·  2 min ago        │  ← Unread (bg tint)
├──────────────────────────────────────────────────┤
│  [Avatar]  Bob invited you to "Design System"    │
│            ·  1 hr ago                           │  ← Read (plain)
└──────────────────────────────────────────────────┘
```

**Specifications:**
- Header: `text-base-bold`, `color-neutral-900`; "Mark all read" Ghost link right-aligned
- Divider lines between notifications
- Unread notification row: `bg-primary-light` (`#DEEBFF`) background; blue dot `8px` left of avatar
- Read notification row: `color-neutral-0` background
- Notification row on hover: `bg-neutral-100`, `cursor: pointer`
- Clicking a notification: navigates to `/board/:boardId`, opens the card detail modal, marks notification as read
- Empty state: centered text *"You have no notifications"*, `color-neutral-500`
- Dropdown closes on click outside or `Escape`

---

### 4.14 Avatar & User Menu

**Trigger:** Clicking the user avatar in the Top Nav
**Size:** `width: 220px`
**Position:** Anchored below the avatar, right-aligned

```
┌──────────────────────────────┐
│  [Avatar]  Full Name         │
│            email@example.com │
├──────────────────────────────┤
│  Log out                     │
└──────────────────────────────┘
```

**Specifications:**
- User info section: Avatar (`md`) + full name (`text-base-medium`) + email (`text-xs`, `color-neutral-500`)
- Divider after user info
- "Log out" item: `text-base`, `color-danger` on hover
- Closes on click outside or `Escape`

---

## 5. Interaction Patterns

### 5.1 Drag & Drop

**Library:** dnd-kit (as specified in technical spec)

**Card Dragging:**
1. User presses down on a card for `>150ms` to initiate drag (prevents accidental drag on click)
2. Drag initiates: card clone follows cursor; original position shows a **ghost placeholder** (dashed `2px` border, `color-primary-light` background, same `height` as card)
3. While hovering over a list: a **drop indicator line** (`3px solid color-primary`, full list width) shows insertion point between cards
4. On drop: optimistic update moves card immediately; ghost placeholder disappears
5. Rollback: card snaps back to original position with a shake animation (3 cycles of `±4px` horizontal translate, 300ms total)

**List Dragging:**
1. Initiated by clicking the `≡` drag handle in the list header
2. Dragged list: `shadow-dragging`, slight `rotate(1.5deg)` tilt, semi-transparent (`opacity: 0.9`)
3. Sibling lists shift horizontally to show insertion gap
4. On drop: optimistic update reorders lists; tilt animation reverses

**Drag Accessibility:**
- Keyboard drag: activated by focusing a card and pressing `Space`; arrow keys move the card; `Space` again to drop; `Escape` to cancel
- ARIA attributes: `role="listitem"`, `aria-grabbed`, `aria-dropeffect="move"`

---

### 5.2 Inline Editing

**Applies to:** List title, Board name, Card creation, List creation

**Behavior Pattern:**
1. User clicks the editable element
2. The element is replaced by a `<input>` or `<textarea>` with the same dimensions and font styles, pre-filled with current value, all text selected
3. Blurring the input → saves (unless empty, which reverts for titles; empty submits nothing for new item creation)
4. `Enter` → saves (for single-line inputs); `Shift+Enter` → newline (for textareas)
5. `Escape` → cancels and reverts to the previous value
6. Saving shows a brief subtle animation: background flashes `color-primary-light` for 300ms then fades back

---

### 5.3 Optimistic UI & Rollback

All mutating operations (create, update, move, delete) follow this pattern:

1. **Optimistic Apply:** The UI state is updated instantly, before the API call completes
2. **API call:** Fires in the background
3. **Success:** Nothing visible changes (already applied); internal state is reconciled with server response
4. **Failure:**
   - UI state is rolled back to the pre-mutation snapshot
   - An error toast is shown (see §4.11)
   - For drag & drop specifically: the card/list performs a snap-back animation

---

### 5.4 Real-Time Presence Indicators

**Joining notification:** When a new user joins the board, their avatar slides into the Active Users Bar (§4.9) with a fade-in animation. No toast or disruptive notification.

**Card Interaction State:**
- **Triggered when:** Another user opens the Card Detail Modal for a card, or is dragging it
- **Visual:** A `3px` colored left border on the card thumbnail (user's avatar color) + a `20px` circular avatar badge pinned to the top-right corner of the card, `border: 2px solid color-neutral-0`
- **Tooltip:** Hovering the avatar badge shows "Jane is editing this card" or "Jane is moving this card"
- **Removal:** The indicator fades out within ≤2 seconds of the user closing the modal or finishing the drag

**Connection Loss Banner:**
- A persistent full-width yellow banner `(background: #FFF0B3, color: #172B4D)` appears at the top of the board canvas (below the Board Header)
- Text: "⚠ Connection lost. Trying to reconnect…" with an animated spinner
- All list/card interactions are disabled (a transparent pointer-events overlay is applied to the board canvas)
- On reconnection: banner slides up and dismisses; board state is re-synced silently

---

## 6. Responsive Design

### Breakpoints

| Name | Width | Description |
|---|---|---|
| `mobile` | < 640px | Single-column; simplified layout |
| `tablet` | 640px – 1024px | Adapted dashboard grid; board scrollable |
| `desktop` | > 1024px | Full layout as described in this spec |

### Dashboard Responsiveness

| Breakpoint | Board Card Grid |
|---|---|
| Desktop | 4+ columns, auto-fill `200px` min |
| Tablet | 2–3 columns |
| Mobile | 1 column (full-width cards, `height: 64px`) |

### Board View Responsiveness

- Board canvas is always horizontally scrollable regardless of screen width
- On mobile: lists are `240px` wide; the board header collapses: board name truncated, progress bar hidden (accessible via sidebar), active users bar shows max 2 avatars
- Card detail modal on mobile: full-screen (`100vw × 100vh`), sidebar becomes a bottom drawer

### Navigation Responsiveness

- On mobile: Top nav collapses to logo + hamburger menu (☰); menu drawer slides from left with Dashboard link, notification bell, and user info

---

## 7. Accessibility

### Focus Management

- Every interactive element (buttons, inputs, links, drag handles) is reachable via `Tab` / `Shift+Tab`
- Focus ring: `2px solid color-primary`, `offset: 2px`, visible on keyboard focus; hidden on mouse focus
- On modal open: focus moves to the first interactive element inside the modal
- On modal close: focus returns to the element that triggered the modal

### ARIA Roles & Labels

| Element | ARIA |
|---|---|
| Board canvas lists container | `role="list"` |
| Each list column | `role="listitem"`, `aria-label="[List Name] list"` |
| Each card | `role="listitem"`, `aria-label="[Card Title]"` |
| Active Users bar | `role="group"`, `aria-label="Active board members"` |
| Progress bar | `role="progressbar"`, `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-label="Board progress"` |
| Notification bell | `aria-label="Notifications"`, `aria-haspopup="true"` |
| Modal overlay | `role="dialog"`, `aria-modal="true"`, `aria-labelledby="[modal-title-id]"` |
| Toast | `role="status"` (success/info) or `role="alert"` (error/warning) |

### Color Contrast

- All text must meet WCAG AA contrast ratios: ≥ 4.5:1 for normal text, ≥ 3:1 for large text and UI components
- Labels and badges never rely on color alone: always include a text label or icon
- Due date states use text ("Due Soon", "Overdue") in addition to color

### Keyboard Shortcuts

| Key | Context | Action |
|---|---|---|
| `Tab` | Global | Navigate interactive elements |
| `Shift+Tab` | Global | Navigate backwards |
| `Enter` / `Space` | Focused button | Activate |
| `Escape` | Modal open | Close modal |
| `Escape` | Inline edit active | Cancel edit |
| `Escape` | Drag in progress | Cancel drag |
| `Space` | Card focused | Begin keyboard drag |
| Arrow keys | Keyboard drag active | Move card/list in direction |
| `Space` (2nd press) | Keyboard drag active | Drop at current position |

---

## 8. Animation & Transitions

| Element | Animation | Duration | Easing |
|---|---|---|---|
| Modal open | Fade in + scale `0.96→1` | 200ms | `ease-out` |
| Modal close | Fade out + scale `1→0.96` | 150ms | `ease-in` |
| Sidebar panel slide | `translateX(320px→0)` | 250ms | `ease` |
| Toast appear | Slide in from right + fade | 200ms | `ease-out` |
| Toast dismiss | Slide out to right + fade | 150ms | `ease-in` |
| Card drag start | Tilt + shadow grow | 150ms | `ease-out` |
| Card drop | Tilt reset + shadow shrink | 200ms | `ease-in-out` |
| Card drag-fail rollback | Snap + shake `±4px` ×3 | 300ms | `ease-in-out` |
| List drag start | Tilt + shadow | 150ms | `ease-out` |
| Avatar join (Active Users bar) | Fade + `translateX(8px→0)` | 200ms | `ease-out` |
| Avatar leave (Active Users bar) | Fade + scale `1→0` | 200ms | `ease-in` |
| Progress bar fill change | Width transition | 400ms | `ease-in-out` |
| 100% confetti | One-shot particle burst | 3000ms | CSS animation |
| Inline edit save flash | Background tint flash | 300ms | `ease-in-out` |
| Board list skeleton shimmer | Repeating gradient sweep | 1500ms | `linear` (loop) |
| Dropdown open | Fade + `translateY(-4px→0)` | 150ms | `ease-out` |
| Connection loss banner | Slide down from above | 300ms | `ease-out` |

**Motion preferences:** All animations respect `prefers-reduced-motion: reduce`. When reduced motion is enabled, transitions are replaced with instant state changes (no duration, no transform — fade only if necessary).

---

## 9. Error & Empty States

### Empty States

| Screen | Condition | Illustration | Heading | Subtext | CTA |
|---|---|---|---|---|---|
| Dashboard | No boards | Empty kanban SVG | "You have no boards yet" | "Create a board to start organizing your work." | "Create your first board" (Primary) |
| Board view | No lists | Blank columns SVG | "This board has no lists" | "Add a list to start organizing cards." | "+ Add a list" (inline) |
| List | No cards | — | — | Placeholder text: "No cards" in `color-neutral-300` at list bottom | — |
| Notification dropdown | No notifications | Bell SVG | — | "You have no notifications" | — |
| 404 page | Unknown route | 404 illustration | "Page not found" | "The page you're looking for doesn't exist." | "Go to Dashboard" |

### Error States

| Scenario | UI Treatment |
|---|---|
| Board deleted while viewing | Full-page overlay (above canvas): *"This board has been deleted."* + "Go to Dashboard" button |
| Removed from board while viewing | Full-page overlay: *"You have been removed from this board."* + "Go to Dashboard" button |
| API failure on page load | Centered error card: *"Failed to load. Please refresh."* + "Refresh" button |
| WebSocket disconnected | Yellow persistent banner (see §5.4 Connection Loss Banner) |
| List limit reached (50 lists) | "Add a list" button hidden; inline message at end of list row: *"Boards are limited to 50 lists."* (`text-sm`, `color-neutral-500`) |
| Card limit reached (500 per list) | "Add a card" button hidden; message at bottom of list: *"Lists are limited to 500 cards."* |
| Invite email not found | Inline error below invite input: *"No account found with that email."* |
| User already a board member | Inline error: *"This user is already a member of the board."* |

---

*End of UI Spec v1.0*
