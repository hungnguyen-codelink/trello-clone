# Task-004: Tailwind CSS & Design System Tokens

**Task ID:** 004
**Title:** Configure Tailwind CSS with design system color palette, typography, spacing, shadows, and border-radius tokens
**Estimated LOC:** ~120
**Estimated Time:** 25 min

---

## Description

Set up Tailwind CSS in `apps/web` with a fully customized `tailwind.config.ts` that maps all design tokens from the UI spec into Tailwind utility classes. Configure PostCSS, add Inter font via a CDN import, and create a global CSS file with CSS custom properties and any base styles.

---

## Spec References

- `ui.md` §1.1 Color Palette (all color tokens)
- `ui.md` §1.2 Typography (font family, scale)
- `ui.md` §1.3 Spacing (8px base grid)
- `ui.md` §1.4 Border Radius tokens
- `ui.md` §1.5 Elevation (shadow tokens)

---

## Files to Create / Modify

1. `apps/web/tailwind.config.ts` — extended theme with all color, spacing, radius, shadow tokens
2. `apps/web/postcss.config.js` — tailwindcss + autoprefixer plugins
3. `apps/web/src/index.css` — `@tailwind` directives, Inter font import, CSS custom properties, base resets

---

## Acceptance Criteria

- [ ] All color tokens from UI spec §1.1 are available as Tailwind classes (e.g., `bg-primary`, `text-danger`, `border-neutral-300`)
- [ ] Board background preset colors available (e.g., `bg-board-bg-1` through `bg-board-bg-6`)
- [ ] Label colors available (e.g., `bg-label-green`, `bg-label-red`)
- [ ] Shadow tokens mapped: `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-dragging`
- [ ] Border radius tokens mapped: `rounded-sm` (3px), `rounded-md` (6px), `rounded-lg` (8px), `rounded-xl` (12px), `rounded-full`
- [ ] Inter font loaded and set as default `font-sans`
- [ ] Typography scale matches UI spec §1.2 sizes/weights via Tailwind `fontSize` config
- [ ] `npm run dev` starts Vite with Tailwind compiling correctly

---

## BDD Scenarios

_Infrastructure/styling task — no BDD scenarios apply._

---

## Dependencies

- **Task-001** (apps/web package.json with tailwindcss dependency)
