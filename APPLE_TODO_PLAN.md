# Project Plan: Apple Todo Look-Alike — Mobile-First, With Todo Time

> Transform the todo app into a mobile-first app that looks and feels like
> Apple Reminders (iOS), including due date **and time** on every todo.
> Reuse the existing Neon Postgres + Object Storage backend — no new services.

**Status:** v1 is built and verified (Phases 1–4 done). Optional items remain in §8.

## 1. Goal & Non-Goals

**Goal:** A phone-first todo app visually modeled on Apple Reminders:

- Clean grouped lists, big rounded cards, SF-style typography, soft shadows
- One-thumb flow: add, complete, and reschedule a todo without scrolling far
- Every todo can have a **date + time** (e.g. "Today, 5:30 PM"), with Today / Overdue grouping
- Fully responsive: 375px phone → tablet → desktop (desktop gains a sidebar, mobile gets a bottom bar)

**Non-goals (v1):**

- No Apple trademark assets, logos, or copied icons — same *style*, own SVG shapes
- No iCloud sync, push notifications, or native iOS features — web only
- No accounts/auth, sharing, or sub-tasks (possible later phases)
- Keep existing attachments (Object Storage) working

## 2. Design Reference (Apple Reminders traits copied in style)

| Area | Treatment |
|---|---|
| Overall | Light gray background (`#F2F2F7`), white cards, `16–20px` radius, hairline separators `#E5E5EA` |
| Typography | System font stack (`-apple-system, SF Pro, …`), bold screen title (~28px), 16px row titles, gray 13px secondary text |
| Colors | Label `#1C1C1E`, secondary `#8E8E93`, accent blue `#007AFF`; priority flags red/orange/yellow; overdue = red text |
| Todo row | Round checkbox (outline → filled blue with check), title, muted meta line (date·time, list, notes), priority flag, attachment count, delete icon |
| Smart lists | Cards at top on mobile: **Today**, **Scheduled**, **Completed** with tinted icon chips |
| Grouping | Sections with small gray headers: `Overdue`, `Today`, `Tomorrow`, `Upcoming`, `No Date`, `Completed` |
| Add flow | Bottom-anchored **bottom sheet** (slides up, drag handle, rounded top corners) |
| Mobile nav | Bottom tab bar (Today / Scheduled / All / Completed) with safe-area padding |
| Dark mode | Follows `prefers-color-scheme`; dark card `#1C1C1E` on `#000` background |

## 3. Mobile-First Responsive Strategy

| Breakpoint | Layout |
|---|---|
| `< 640px` (phone) | Single column, bottom tab bar fixed, bottom-sheet add/edit, 44px min touch targets |
| `640–1023px` | Centered column max-w 720px, same bottom bar |
| `≥ 1024px` | Left sidebar (smart lists + lists + "New Reminder" button) + main column max-w 720px; bottom bar hidden |

Rules:

- `100dvh`, `viewport-fit=cover`, safe-area insets via `env(safe-area-inset-*)`
- All tap targets ≥ 44×44px; checkbox 24px visual with padded hit area
- `prefers-reduced-motion` respected for sheet/row/checkbox animations

## 4. Features (Todo Time is the core addition)

### 4.1 Todo fields (added by migration `002_add_schedule.sql`)

Kept: `id`, `title`, `done`, `created_at`, attachments. Added:

```sql
ALTER TABLE todos
  ADD COLUMN due_at timestamptz,              -- date + time combined
  ADD COLUMN notes text NOT NULL DEFAULT '',
  ADD COLUMN priority smallint NOT NULL DEFAULT 0
    CHECK (priority BETWEEN 0 AND 3),          -- 0 none, 1 low, 2 medium, 3 high
  ADD COLUMN list_name text NOT NULL DEFAULT 'All Tasks',
  ADD COLUMN completed_at timestamptz,
  ADD COLUMN sort_order double precision NOT NULL DEFAULT 0;
CREATE INDEX idx_todos_due_at ON todos (due_at);
CREATE INDEX idx_todos_list ON todos (list_name);
```

- `due_at` null = no date. Date-only tasks are stored at local midnight and show the day alone (no "12:00 AM").
- `done=true` sets `completed_at = now()` server-side; reopening clears it.

### 4.2 Time UX (custom Apple-style picker)

- **Quick chips:** `No Date` · `Today` · `Tomorrow` · `Next Week` · `Pick…`
- **Calendar:** inline `react-day-picker` calendar (Apple-style: blue circle for the selected day, blue text for today, faded other-month days). Replaces the native `<input type="date">`.
- **Time:** "Time" switch in the sheet. When on, a scroll wheel with **Hour / Minute / AM-PM** columns (5-minute steps, 132px tall, snap + fade mask). Replaces the native `<input type="time">`.
- Default time is the next full hour.
- Row meta examples: `Today · 5:30 PM` (red if overdue), `Tomorrow`, `Mon, Jan 5 · 6:00 PM`, or nothing.
- Smart-list counts and section grouping are computed client-side from `due_at` vs. device-local "now" (refreshed every 30 s).

### 4.3 Core flows

1. **Add:** `+` button (header on mobile, sidebar on desktop) → bottom sheet: title (autofocus) → notes → date chips → calendar → time switch + wheel → priority → list → Save. When the active filter is Today, the sheet starts with Today selected.
2. **Complete:** tap circle checkbox → blue check + strikethrough, moves to Completed.
3. **Edit:** tap row → same sheet pre-filled, including date and time.
4. **Delete:** trash icon on the row, or "Delete Reminder" in the edit sheet.
5. **Filter:** bottom tabs / sidebar / smart-list cards → Today / Scheduled / All / Completed / list.
6. **Attachments:** add, download, remove inside the edit sheet (same API).

## 5. API

| Route | Behavior |
|---|---|
| `GET /api/todos` | Returns `dueAt, notes, priority, listName, completedAt, sortOrder` plus attachments |
| `POST /api/todos` | Accepts `title?, notes?, dueAt?, priority?, listName?`; validates `priority 0–3` and `dueAt` date, else 400 |
| `PATCH /api/todos/[id]` | Accepts the same fields plus `done`; keeps `completed_at` in sync |
| Attachments routes | Unchanged |

Helpers live in `lib/todo-server.ts` (shared select + row serializer).

## 6. File Map

```
app/
  layout.tsx            system font, metadata "Todos", viewport-fit=cover, theme-color
  page.tsx              shell: header, sidebar, bottom bar, sheet state, filters
  globals.css           design tokens, dark mode, animations, calendar + wheel styles
components/
  SmartListCards.tsx    Today / Scheduled / Completed count cards (mobile)
  SectionList.tsx       grouped sections with inset separators
  TodoRow.tsx           checkbox, title, meta line, flag, attach count, delete
  TodoSheet.tsx         bottom sheet: title, notes, chips, calendar, time, priority, list, attachments
  CalendarPanel.tsx     react-day-picker calendar, Apple-style classes
  TimeWheel.tsx         hour / minute / AM-PM scroll wheels
  BottomNav.tsx         mobile tabs (hidden ≥1024px)
  Sidebar.tsx           desktop nav (hidden <1024px)
  PriorityFlag.tsx      colored flag badge
  icons.tsx             small inline SVG icons (no icon package)
lib/
  date.ts               formatDue, isOverdue, groupKey, local date/time helpers
  types.ts              Todo / Attachment / Filter types
  todo-server.ts        shared SQL select + serializer
  db.ts, storage.ts     Neon Postgres pool + Object Storage (unchanged)
db/migrations/
  001_init.sql          todos + todo_attachments
  002_add_schedule.sql  schedule, notes, priority, list, completed_at, sort_order
```

Dependencies added: `react-day-picker` (calendar).

## 7. Implementation Status

### Phase 1 — Foundation ✅
- [x] Design tokens + dark-mode vars in `globals.css`; `viewport-fit=cover`
- [x] Migration `002_add_schedule.sql` applied with `npm run db:migrate`; existing todos still list
- [x] API extended (GET/POST/PATCH) and checked with curl: create with `dueAt` → list → patch done → patch reopen/clear date → bad input 400 → delete 204

### Phase 2 — Mobile UI ✅
- [x] `TodoRow` with circle checkbox, meta line, overdue red, priority flag
- [x] Section grouping + smart-list counts; filter state (All/Today/Scheduled/Completed/list)
- [x] `TodoSheet` bottom sheet with date chips, calendar, time switch + wheel, priority, list, attachments
- [x] `BottomNav` with badges + safe-area; header with big title + date
- [x] Desktop `Sidebar` (≥1024px) using the same filter state

### Phase 3 — Polish ✅ (swipe/reorder left as optional)
- [x] Empty states per filter, loading skeletons
- [x] Micro-animations: checkbox pop, sheet slide-up, backdrop fade (reduced-motion respected)
- [x] Custom Apple-style calendar and time wheel (replaces native inputs)
- [ ] Optional: swipe-to-complete/delete, long-press reorder → `sort_order`
- [ ] Optional: "Undo" toast after completing a todo

### Phase 4 — Verify ✅ (partial manual pass)
- [x] `npm run lint` and `npm run build` clean
- [x] API e2e via curl (fields + validation) and a browser save test (picked 24 Dec, 3:00 PM → stored 15:00 local)
- [x] Headless Chrome screenshots at 390px and 1440px; no horizontal scroll
- [x] Sheet, calendar, and time wheel viewed in a 390px screenshot
- [ ] Manual pass at 375 / 430 / 768 widths on a real device
- [ ] Dark-mode visual check
- [ ] Attachment upload/download/delete UI check in the sheet

## 8. Risks & Decisions

| # | Decision | Choice |
|---|---|---|
| 1 | Timezone handling | Store UTC in `due_at`; format/group in device-local time |
| 2 | "Today" / "Scheduled" definitions | Today = not done and due by end of today (includes overdue). Scheduled = has `due_at` and not done |
| 3 | Font | System stack first (`-apple-system…`) for the iOS feel |
| 4 | Lists | Free-text `list_name`; "All Tasks" default; no lists table in v1 |
| 5 | Date/time input | Custom `react-day-picker` calendar + wheel instead of native browser inputs |
| 6 | Reminders/notifications | Out of scope — badge counts are the signal |
| 7 | Existing data | Migration is additive with defaults; old completed rows got `completed_at = created_at` |

## 9. Acceptance Criteria

- [x] On a 390px viewport, user can add a todo with a date and time, complete it, and filter by Today/Scheduled
- [x] Overdue incomplete todos show red date·time and appear under "Overdue"
- [x] Desktop ≥1024px shows a sidebar; mobile shows a bottom nav
- [x] Existing API flows still work (todos list + attachments routes unchanged)
- [x] Calendar and time wheel look Apple-style and save the correct time
- [ ] Dark mode and all target widths checked by hand on a device
