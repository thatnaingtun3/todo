# Project Plan: Sci-Fi Cyber UI Redesign

> Replace the Apple Reminders look with a **Sci-Fi / Cyber** look.
> No changes to the database, API routes, or features. This is a UI and
> style change on top of the current app. The old plan stays in
> `APPLE_TODO_PLAN.md` for reference.

**Status:** Implemented (Phases 1–3). Automated checks pass; visual pass pending.

## 1. Goal & Non-Goals

**Goal:** The same todo app (dates, times, priority, lists, attachments,
smart lists, bottom sheet, calendar, time wheel) with a dark, neon,
terminal-style visual design:

- Dark blue-black surfaces with bright cyan and magenta accents
- Thin lines, glow on active items, corner brackets, and a faint grid
- Monospace / technical headings; clean readable body text
- Same one-thumb mobile flow, now in a HUD (heads-up display) style

**Non-goals (v1):**

- No change to data shape, migrations, API, or Neon Postgres / Object Storage
- No new features (no auth, sharing, notifications, sub-tasks)
- No heavy 3D, WebGL, or video backgrounds — CSS only
- Do not copy any game, film, or brand assets; all shapes and icons are our own SVG / CSS

## 2. Design Direction (Cyber look)

| Area | Treatment |
|---|---|
| Base | Deep navy-black background `#05070D` with a faint cyan grid (24px lines, ~5% opacity) and a soft radial glow at the top |
| Surface | Panel `#0B111C` at ~85% opacity, 1px border `#1E2A3D`, sharp `8–12px` corners, optional cut corner (chamfer) via clip-path |
| Text | Main `#E6F1FF`, muted `#7A8CA6`, mono for labels and numbers |
| Accent A | Cyan `#22D3EE` — primary actions, active tabs, selected day, time wheel selection |
| Accent B | Magenta `#F472B6` — overdue, high priority, alerts |
| Accent C | Amber `#FBBF24` — medium priority; lime `#A3E635` — done / completed |
| Glow | `box-shadow: 0 0 12px rgba(34,211,238,.35)` on active items only, never on long text |
| Corners / HUD | Small L-shaped corner brackets on cards and the sheet header |
| Motion | Fast 120–200ms ease-out; scanline sweep on the sheet open; checkbox pulse; all off with `prefers-reduced-motion` |
| Readability | Body text stays high-contrast; glow is decoration only; no neon text over neon background |

## 3. Design Tokens (`app/globals.css`)

Replace the light/dark Apple tokens with cyber tokens. Cyber is dark-first;
light mode is dropped for v1 (the page always uses the cyber theme).

```css
:root {
  --bg: #05070d;
  --panel: #0b111c;
  --panel-2: #111a2b;
  --line: #1e2a3d;
  --text: #e6f1ff;
  --muted: #7a8ca6;
  --cyan: #22d3ee;
  --magenta: #f472b6;
  --amber: #fbbf24;
  --lime: #a3e635;
  --danger: #fb7185;
  --grid: rgba(34, 211, 238, 0.06);
  --glow-cyan: 0 0 12px rgba(34, 211, 238, 0.35);
  --glow-magenta: 0 0 12px rgba(244, 114, 182, 0.35);
}
```

Tailwind v4 `@theme inline` maps these to color names (`bg-bg`, `bg-panel`,
`text-text`, `text-muted`, `border-line`, `text-cyan`, etc.) so components keep
using small utility classes. Existing variable names (`--background`,
`--foreground`, `--card`, `--separator`, `--accent`, `--danger`, `--fill`) are
aliased to the new values first, so the app stays usable during the switch.

Fonts: add one technical display font for headings and numbers (e.g.
`Orbitron` or `Chakra Petch` via `next/font/google`) and one mono font for
labels (`JetBrains Mono` or the existing `Geist Mono`). Body text uses the
system sans stack for speed and readability.

CSS helpers to add:
- `.cyber-grid` — background grid layer on `body`
- `.hud-panel` — panel color, 1px line, cut corner, optional corner brackets
- `.hud-glow` / `.hud-glow-magenta` — the two glows
- `.scanline` — moving light line for the sheet open animation
- `@media (prefers-reduced-motion: reduce)` — disable scanline, pulse, slide

## 4. Mobile-First Responsive Strategy

Keep the current breakpoints and structure. Only the skin changes.

| Breakpoint | Layout |
|---|---|
| `< 640px` | Single column, HUD panels full width, bottom tab bar with glowing active tab, bottom sheet with scanline |
| `640–1023px` | Centered column max-w 720px, same bottom bar |
| `≥ 1024px` | Left HUD sidebar (smart lists, lists, "NEW REMINDER" button) + main column max-w 720px; bottom bar hidden |

Rules:
- All tap targets ≥ 44×44px (unchanged)
- Safe-area insets and `viewport-fit=cover` (unchanged)
- No horizontal scroll at 375px (grid background must not cause overflow)
- Glow effects stay small and do not blur text

## 5. Component Plan (file by file)

| File | Cyber changes |
|---|---|
| `app/layout.tsx` | Add display + mono fonts, `themeColor` `#05070d`, title "TODOS // SYSTEM" (or "Todos"), body class for grid background |
| `app/globals.css` | New tokens, grid, HUD panel, glow, chamfer, scanline, reduced-motion rules |
| `app/page.tsx` | Header as HUD title block: small mono kicker (`TASK_QUEUE // 2026-12-22`), big display title, cyan `+` square button with corner brackets. Keep all logic as-is |
| `components/SmartListCards.tsx` | Three HUD tiles: mono label, big display count, cyan/magenta/lime icon chips, glowing ring on the active tile |
| `components/SectionList.tsx` | Section headers as mono tags with a short cyan line; panel with corner brackets; separator as a dashed line |
| `components/TodoRow.tsx` | Checkbox as a square/hex outline that fills cyan and glows when done; done title in muted lime with strike; meta line mono; overdue meta in magenta; priority flag in amber/magenta |
| `components/PriorityFlag.tsx` | New colors: low = lime, medium = amber, high = magenta |
| `components/BottomNav.tsx` | HUD bar with top cyan line, active tab gets cyan icon + glow + small underline; badges as mono counters |
| `components/Sidebar.tsx` | HUD sidebar with mono section labels, active item as cyan left bar + glow, "NEW REMINDER" as chamfered cyan button |
| `components/TodoSheet.tsx` | Panel with scanline at the top edge, mono field labels, inputs as dark well fields with cyan focus ring, chips as HUD pills (active = cyan fill + glow), priority buttons as HUD tiles, delete button in magenta |
| `components/CalendarPanel.tsx` | Same `react-day-picker`, restyled through `classNames` + `.cyber-calendar` CSS: mono weekday labels, selected day = cyan square with glow, today = cyan outline, outside days dim |
| `components/TimeWheel.tsx` | Same wheel logic; center band = cyan-tinted panel with cyan line, selected value cyan mono, fade mask kept |
| `components/icons.tsx` | Same icons; optional stroke width tweak for the technical look |

## 6. Data & API (unchanged)

- No SQL migration, no API route edits.
- `lib/date.ts`, `lib/types.ts`, `lib/todo-server.ts` stay unchanged.
- Filters, grouping, date/time saving, attachments, and validation behave exactly as today.

## 7. Implementation Phases

### Phase 1 — Tokens + shell
- [ ] Add cyber tokens, aliases, grid, HUD panel, glow, chamfer, scanline CSS
- [ ] Add display + mono fonts in `app/layout.tsx`; set `themeColor` `#05070d`
- [ ] Restyle `app/page.tsx` header, add grid background to `body`
- [ ] Check the app still renders and lists todos (no logic change)

### Phase 2 — Lists and navigation
- [ ] `SmartListCards` HUD tiles
- [ ] `SectionList` headers, brackets, dashed separators
- [ ] `TodoRow` square checkbox, glow, mono meta, new priority colors
- [ ] `BottomNav` and `Sidebar` cyber skin

### Phase 3 — Sheet, calendar, time wheel
- [ ] `TodoSheet` fields, chips, priority tiles, scanline, delete button
- [ ] `CalendarPanel` `.cyber-calendar` styles (selected, today, outside)
- [ ] `TimeWheel` center band and selected color
- [ ] Add/edit/save flow check with a date + time

### Phase 4 — Verify
- [ ] `npm run lint` and `npm run build` clean
- [ ] Screenshots at 390px and 1440px; no horizontal scroll
- [ ] Check contrast of body text, muted text, and all accent states
- [ ] Check empty states, loading skeleton, error banner in cyber style
- [ ] Check `prefers-reduced-motion` disables scanline, pulse, slide
- [ ] API smoke test: create with date + time, list, patch done, delete

## 8. Risks & Decisions

| # | Decision | Choice |
|---|---|---|
| 1 | Light mode | Drop it in v1; cyber theme is always dark. Re-add later as a "daylight" variant if needed |
| 2 | Fonts | One display font + one mono from Google Fonts via `next/font`; body uses system sans |
| 3 | Glow cost | Glow only on small active elements, never on many rows at once |
| 4 | Old Apple styles | Remove from `globals.css` after the switch so the two themes do not fight |
| 5 | Dropdown/date inputs | Still custom (calendar + wheel); no native controls return |
| 6 | Old plan file | Keep `APPLE_TODO_PLAN.md` as history; this file becomes the active plan |

## 9. Acceptance Criteria

- [ ] Whole app uses the cyber theme: dark panels, cyan/magenta accents, mono labels, grid background
- [ ] Mobile bottom nav + bottom sheet work and look like the same HUD system
- [ ] Calendar selected/today states are clear; time wheel selection is clear
- [ ] No horizontal scroll at 375px; all tap targets ≥ 44px
- [ ] Text contrast is readable; glow does not hurt readability
- [ ] All existing flows work: add, edit, complete, delete, filter, lists, attachments, date + time save
- [ ] `npm run lint` and `npm run build` pass
