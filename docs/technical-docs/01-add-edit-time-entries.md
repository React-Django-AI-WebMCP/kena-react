# Technical Document: Add and Edit Time Entries

**User story:** As a user, I want to add and edit time entries in a modal or side panel so that I can log my work and update existing entries with project, task, date, times, description, and billable status.

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source: [combined-requirement-and-ui-documentation.md](../combined-requirement-and-ui-documentation.md) (§1.1 Add/Edit, §2.4), [API Mock Data Catalog](../../API%20Mock%20Data%20Catalog.md). No invention.

---

## 1. Scope Boundary

### In scope (this story only)

- Opening Add or Edit time entry via a modal or side panel (requirement §1.2, §2.4).
- Form fields: Project (selection from fixed list), Task (selection; fixed + user-created, under project), Date (date picker), Start time, End time, Total hours (calculated, possibly editable), Description (multi-line, max 150 chars, variable), Billable (checkbox/toggle), status as per design (§2.4).
- Time calculation: total hours from start/end; if user changes total hours, update start or end accordingly (§1.1).
- No default date/time for new entries (requirement).
- Actions: Cancel (closes without saving), Save (saves and closes).
- Create: POST `/api/calendar/log-entries/` (Catalog §4.1).
- Edit: PUT `/api/calendar/log-entries/{id}/` (Catalog §4.2).
- Projects/tasks for dropdowns: GET `/api/calendar/projects` (Catalog §3.2).

### Out of scope (this story)

- List view, calendar view, delete, duplicate, filter, navigation, drag-and-drop.
- Status-based edit restrictions (Phase 2).

### Boundary rule

Only APIs and shapes from the API Mock Data Catalog. No new endpoints or fields.

---

## 2. Frontend Blueprint

**Stack:** React; project structure per architecture; RTK Query; types from catalog. Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- Add/Edit time entry: modal or side panel only. Opened from "+ Add Time Entry" or from list/calendar Edit action (entry point; implementation of opener is in other stories).

### Data flow (catalog only)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/projects` | Load projects and tasks for Project and Task dropdowns (Catalog §3.2). |
| POST | `/api/calendar/log-entries/` | Create time entry (Catalog §4.1). |
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry (Catalog §4.2). |

- **POST create:** Body `CreateLogEntryRequest`: `project_id`, `task_id`, `start_time`, `end_time`, `is_billable`, `description`, `mentioned_employees`. Response per Catalog §4.1.
- **PUT update:** Body `UpdateLogEntryRequest` (same field set). Response same shape as create (Catalog §4.2).

### UI components (existing only)

- **Modal / side panel:** Existing Dialog or Sheet. Title "Add Time Entry" or "Edit Time Entry". Fields: Project (select), Task (select), Date (date picker), Start time, End time, Total hours (calculated/editable), Description (multi-line, max 150), Billable (checkbox/toggle), status as per design. Buttons: Cancel, Save (§2.4). No new primitives.

### Validation (no invention)

- Description max length: 150 (variable per requirement).
- Backend enforces `end_time > start_time` (Catalog §4.2); frontend may mirror.
- No default date/time for new entries.

---

## 3. Backend Blueprint

**Base:** Django; `path("api/calendar/", include("calendars.urls"))` (Catalog §3).

### Endpoints (this story)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/calendar/projects` | Projects + tasks for dropdowns (Catalog §3.2). |
| POST | `/api/calendar/log-entries/` | Create time entry (Catalog §4.1). |
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry (Catalog §4.2). |

Request/response shapes: catalog only. Validation: `end_time > start_time`; backend raises `INVALID_TIME_RANGE` (Catalog §4.2).

---

## 4. Data Schema

**Rule:** Only entities/fields from catalog payloads used by this story.

### Relevant to this story

- **Time entry (log entry):** id, project_id, task_id, start_time, end_time, description, is_billable, entry_type, duration, mentioned_employees/attendees; overlap_message optional (Catalog §4.1, §4.2).
- **Project:** id, project_name, project_color, client_name, is_billable, is_active; tasks[] (Catalog §3.2).
- **Task:** id, task_name, is_active, is_deleted; project association (Catalog §3.2).

Full DB schema: from backend codebase; not defined here.

---

## 5. NEEDS CLARIFICATION

- **Status field:** Requirement §2.4 mentions "status in the form as per design"; catalog create/update do not list status. Is status Phase 2 or an existing backend field not in catalog?
- **User-created tasks:** Requirement says tasks can be user-created; catalog has no "create task" API. How are new tasks created (or is that Phase 2)?
- **Partial update (PUT):** Catalog §4.2 note: partial update semantics (e.g. clearing fields) — NEEDS CLARIFICATION.
- **Project/task color metadata:** Catalog §6 — should frontend depend on richer project color in create/update responses?
