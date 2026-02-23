# Technical Document: View Time Entries in Calendar and Navigate Periods

**User story:** As a user, I want to see my time entries on a calendar grid and move between time periods (day/week/month) and jump to today so that I can plan and review my time visually.

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source: [combined-requirement-and-ui-documentation.md](../combined-requirement-and-ui-documentation.md) (§1.1 View/Navigation, §2.1, §2.3), [API Mock Data Catalog](../../API%20Mock%20Data%20Catalog.md). No invention.

---

## 1. Scope Boundary

### In scope (this story only)

- Calendar grid view: day-of-week headers, time axis (e.g. hours), date labels per column, current day visually highlighted (§2.3, §2.1).
- Time entry blocks on the grid: show duration; typically project/task (and optionally hours); resize handles on blocks (resize behavior in drag-and-drop story) (§2.3).
- Unassigned/unscheduled: dedicated area (e.g. sidebar) listing unassigned tasks or unscheduled entries with drag handles; drag onto calendar is in drag-and-drop story (§2.3).
- "+ Add Time Entry" control visible; opens add flow (add flow in add/edit story) (§2.3).
- Navigation: date picker, previous/next period controls, "Today" control, way to switch between Day / Week / Month (or equivalent) (§2.1).
- Data: GET `/api/calendar/log-entries?date=YYYY-MM-DD` (Catalog §3.3); optionally GET `/api/calendar/week-bubble?date=YYYY-MM-DD` for week summary (Catalog §3.1).

### Out of scope (this story)

- Add/Edit form, delete confirmation, list view, filter, drag-and-drop move/resize logic (only the visual placement of blocks and presence of resize handles/unassigned area).
- Lower section (reporting/summary) — NEEDS CLARIFICATION per requirement §2.6.

### Boundary rule

Only catalog APIs and shapes. No new endpoints or fields.

---

## 2. Frontend Blueprint

**Stack:** React; project structure; RTK Query; types from catalog. Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- Time Tracker page in calendar view: grid, entry blocks, unassigned area, navigation controls, "+ Add Time Entry". No invented routes.

### Data flow (catalog only)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Load entries for chosen date/week (Catalog §3.3). |
| GET | `/api/calendar/week-bubble?date=YYYY-MM-DD` | Optional week summary (Catalog §3.1). |

- **GET log-entries:** Wrapped response; `data` has `week_total_hours`, `days[]` with `projects[]` and `log_entries[]` (Catalog §3.3). Frontend maps to calendar grid (day columns, time rows, blocks).
- **GET week-bubble:** `data` has `week_day_data[]` (day, date, variant, daily_clocked_hours), `total_clocked_hours`, `employee_id` (Catalog §3.1). Optional for this story.

### UI components (existing only)

- **Calendar grid:** Day headers, time axis, date labels per column, current day highlight. If no existing "calendar grid" (day/week with time axis and blocks) or "resizable block" component, see NEEDS CLARIFICATION (§2.3).
- **Time entry blocks:** Show duration, project/task (and optionally hours); resize handles (interaction in drag-and-drop story).
- **Unassigned area:** Dedicated area (e.g. sidebar) with list and drag handles (drag interaction in drag-and-drop story).
- **Navigation:** Date picker, previous/next, Today, Day/Week/Month switch — existing date picker and buttons.
- **Add entry control:** Button or link "+ Add Time Entry" that opens add flow.

---

## 3. Backend Blueprint

**Base:** Django; calendar URLs per Catalog §3.

### Endpoints (this story)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Log entries by date (Catalog §3.3). |
| GET | `/api/calendar/week-bubble?date=YYYY-MM-DD` | Week summary, optional (Catalog §3.1). |

Request/response shapes: catalog only. No extra query params.

---

## 4. Data Schema

**Rule:** Only entities/fields from catalog used by this story.

### Relevant to this story

- **Time entry (log entry):** id, description, start_time, end_time, is_billable, task (id, name); nested under days.projects (Catalog §3.3). Used to render blocks (start/end → slot; duration).
- **Week-bubble (optional):** week_day_data (day, date, variant, daily_clocked_hours), total_clocked_hours, employee_id (Catalog §3.1).

Full DB schema: from backend codebase; not defined here.

---

## 5. NEEDS CLARIFICATION

- **Calendar grid component:** If there is no existing calendar grid (day/week with time axis and resizable blocks): confirm whether to use only existing shadcn primitives or allow new composition; no new component invented in this doc.
- **Lower section (Figma):** Requirement §2.6 — content and scope of summary/reporting area; whether in scope.
