# Technical Document: View Time Entries in List and Filter by Project and Task

**User story:** As a user, I want to see my time entries in a list grouped by project/task and filter them by project and task so that I can find and review entries quickly.

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source: [combined-requirement-and-ui-documentation.md](../combined-requirement-and-ui-documentation.md) (§1.1 View/Filter, §2.1, §2.2), [API Mock Data Catalog](../../API%20Mock%20Data%20Catalog.md). No invention.

---

## 1. Scope Boundary

### In scope (this story only)

- List-based view of time entries: entries grouped (e.g. by project/task or "Unassigned") (§2.2).
- Entry row/card shows: project name, task name, date, time range (start–end), total hours, billable indicator, status indicator (as per design) (§2.2).
- Filter: user can narrow entries by project and by task only; visible search/filter control (e.g. top bar) (§2.1, requirement §1.1). Catalog has no filter query param for log-entries — filtering is **client-side** on loaded data.
- Actions on entry: control (e.g. ellipsis menu) exposing Edit, Delete, Duplicate (§2.2); actual behavior implemented in other stories.
- Drag handle on each entry; visible drop zones or highlighting when dragging — simple (§2.2); actual drag behavior in drag-and-drop story.
- Data: GET `/api/calendar/log-entries?date=YYYY-MM-DD` (Catalog §3.3), GET `/api/calendar/projects` (Catalog §3.2) if needed for filter options.

### Out of scope (this story)

- Add/Edit form, delete confirmation flow, calendar view, navigation (date picker/prev/next/Today/Day-Week-Month), drag-and-drop move/resize logic.
- Filters other than project and task (date range, user, status, billable).

### Boundary rule

Only catalog APIs and shapes. No new endpoints or fields.

---

## 2. Frontend Blueprint

**Stack:** React; project structure; RTK Query; types from catalog. Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- Time Tracker page in list view: list of entries (grouped), filter bar, entry rows with actions and drag handle. No invented routes.

### Data flow (catalog only)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Load entries for chosen date/week (Catalog §3.3). |
| GET | `/api/calendar/projects` | Projects and tasks for filter options (Catalog §3.2). |

- **GET log-entries:** Wrapped response `{ status, message, data }`; `data` has `week_total_hours`, `days[]` with `projects[]` and `log_entries[]` (Catalog §3.3). Frontend groups/flattens for list and applies client-side filter by project/task.
- **GET projects:** `data` = array of project with `tasks[]` (Catalog §3.2).

### UI components (existing only)

- **List structure:** Entries grouped by project/task or Unassigned. Use existing list/table/card primitives (e.g. shadcn). If no existing "list with drag handle and drop zones" or "entry card" component, see NEEDS CLARIFICATION (§2.2).
- **Entry row/card:** Project name, task name, date, time range, total hours, billable indicator, status indicator; ellipsis menu (Edit, Delete, Duplicate); drag handle.
- **Filter:** Project and task only — existing Select or combobox; drives client-side filter on loaded entries.

---

## 3. Backend Blueprint

**Base:** Django; calendar URLs per Catalog §3.

### Endpoints (this story)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Log entries by date (Catalog §3.3). |
| GET | `/api/calendar/projects` | Projects + tasks (Catalog §3.2). |

No extra query params (e.g. filter); catalog has only `date` for log-entries.

---

## 4. Data Schema

**Rule:** Only entities/fields from catalog used by this story.

### Relevant to this story

- **Time entry (log entry):** id, description, start_time, end_time, is_billable, task (id, name); project context from parent in `days.projects` (Catalog §3.3).
- **Project:** id, name, client_name, icon_color, background_color, is_billable, tasks[], log_entries[] (Catalog §3.3).
- **Task:** id, name (Catalog §3.2, §3.3).

Full DB schema: from backend codebase; not defined here.

---

## 5. NEEDS CLARIFICATION

- **List/drag components:** If there is no existing "list with drag-and-drop" or "entry card" component: confirm whether to use only existing shadcn primitives or allow new composition; no new component invented in this doc.
- **Status indicator:** Requirement §2.2 mentions status indicator; catalog log-entries response does not list a status field. Is status in API or Phase 2?
- **Log-entries fields:** Catalog §6 — which of total_minutes, overlap_message, etc. are required long-term vs internal?
