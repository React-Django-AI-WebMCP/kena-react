# Time Tracker — Technical Document

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source documents: [docs/combined-requirement-and-ui-documentation.md](combined-requirement-and-ui-documentation.md), [API Mock Data Catalog.md](../API%20Mock%20Data%20Catalog.md). No logic, APIs, fields, or validations are invented beyond these.

---

## 1. Scope Boundary

### In scope (from requirement + epic)

- **Time entry CRUD:** Create, edit, delete (with confirmation), duplicate.
- **Time entry fields:** Project (fixed list), task (fixed + user-created, under project), date, start time, end time, total hours (calculated/editable), description (max 150 chars, variable), billable; no default date/time (requirement doc §1.1).
- **List view:** Entries grouped by project/task or Unassigned; row shows project, task, date, time range, total hours, billable, status; ellipsis (Edit, Delete, Duplicate); drag handle; simple drop zones (§2.2).
- **Calendar view:** Day headers, time axis, date labels, current day highlight; entry blocks with duration/project/task and resize handles; unassigned area with drag handles; "+ Add Time Entry" (§2.3).
- **Navigation:** Date picker, previous/next period, Today, Day/Week/Month (§2.1).
- **Filter:** By project and task only (§1.1, §2.1).
- **Add/Edit:** Modal or side panel with fields and Cancel/Save (§2.4).
- **Delete:** Confirmation dialog (title, message, Cancel, Delete destructive) (§2.5).
- **Drag-and-drop:** List (move entry between project/task), calendar (move between slots/days, unassigned onto calendar, resize blocks); keep simple (§1.1).

### Out of scope (from epic)

- Status-based edit/delete restrictions (Phase 2).
- Filters other than project and task (no date range, user, status, or billable).
- Complex drag-and-drop (detailed valid/invalid feedback, date-range or project rules).
- Lower section (reporting/summary) — NEEDS CLARIFICATION per requirement doc (§2.6).

### Boundary rule

Only APIs and shapes present in the API Mock Data Catalog are in scope for backend/frontend integration. No new endpoints or request/response fields.

---

## 2. Frontend Blueprint

**Stack:** React; path aliases and structure per project architecture (`src/pages`, `src/components/common`, `src/store/api`, etc.). RTK Query extends `baseApi`; types from `services/api/types.ts` (or equivalent). Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- **One Time Tracker (Calendar) page:** List view and calendar view (switch or both visible per design). No invented routes.

### Data flow (catalog only)

| Method | Endpoint | Purpose | Reference |
|--------|----------|---------|-----------|
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Load entries for chosen date/week | Catalog §3.3 |
| GET | `/api/calendar/projects` | Projects and tasks for dropdowns and filter | Catalog §3.2 |
| GET | `/api/calendar/week-bubble?date=YYYY-MM-DD` | Optional week summary | Catalog §3.1 |
| POST | `/api/calendar/log-entries/` | Create time entry | Catalog §4.1 |
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry | Catalog §4.2 |
| DELETE | `/api/calendar/log-entries/{id}/` | Delete time entry | Catalog §4.3 |
| POST | `/api/calendar/log-entries/{id}/duplicate/` | Duplicate entry | Catalog §4.4 |

- **GET log-entries:** Wrapped response `{ status, message, data }`; `data` has `week_total_hours` and `days[]` with `projects[]` and `log_entries[]` per Catalog §3.3.
- **GET projects:** `data` is array of project with `id`, `project_name`, `project_color`, `client_name`, `is_billable`, `is_active`, `tasks[]` (task: `id`, `task_name`, `is_active`, `is_deleted`) per Catalog §3.2.
- **POST create:** Body `CreateLogEntryRequest`: `project_id`, `task_id`, `start_time`, `end_time`, `is_billable`, `description`, `mentioned_employees`; response shape per Catalog §4.1.
- **PUT update:** Body `UpdateLogEntryRequest` (same fields as create); response same as create; Catalog §4.2.
- **DELETE:** Response `{ status: 200, message, data: null }`; Catalog §4.3.
- **POST duplicate:** Body optional overrides (`DuplicateLogEntryRequest`); response as create with new id; Catalog §4.4.

Filter by project and task: catalog does not define a filter query param for log-entries; filtering is **client-side** on loaded data.

### UI components (existing only)

Map requirement doc to **existing** components only (e.g. shadcn/ui in `components/common/ui`: Button, Dialog, Input, Checkbox, Select, etc.). No new primitives invented.

- **Modal / side panel (Add and Edit time entry):** Use existing Dialog or Sheet. Title "Add Time Entry" or "Edit Time Entry". Fields: Project (select), Task (select), Date (date picker), Start time, End time, Total hours (calculated/editable), Description (multi-line, max 150), Billable (checkbox/toggle), status as per design (§2.4). Actions: Cancel, Save.
- **Confirmation dialog (Delete):** Existing AlertDialog or Dialog with destructive action; title and message per §2.5.
- **List view:** Entry row/card, ellipsis menu (Edit, Delete, Duplicate), drag handle, drop zones (§2.2). If the project has no existing list-with-drag-and-drop or entry-card component, see NEEDS CLARIFICATION.
- **Calendar view:** Grid (day headers, time axis, date labels, current day), entry blocks with resize handles, unassigned area (§2.3). If the project has no existing calendar-grid or resizable-block component, see NEEDS CLARIFICATION.
- **Filter:** Project and task only — existing Select or combobox; drives client-side filtering of loaded entries.
- **Navigation:** Date picker, previous/next, Today, Day/Week/Month — existing date picker and buttons.

### Validation (no invention)

- Description max length: 150 (variable per requirement).
- Backend enforces `end_time > start_time` (Catalog §4.2); frontend may mirror for UX.
- No default date/time for new entries (requirement).

---

## 3. Backend Blueprint

**Base:** Django; API prefix `/api` (e.g. `config/urls.py`). Calendar under `path("api/calendar/", include("calendars.urls"))`. Catalog §3.

### Endpoints (no new ones)

| Method | Endpoint | Purpose | Request/Response |
|--------|----------|---------|-------------------|
| GET | `/api/calendar/week-bubble?date=YYYY-MM-DD` | Week summary | Catalog §3.1 |
| GET | `/api/calendar/projects` | Projects + tasks | Catalog §3.2 |
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Log entries by date | Catalog §3.3 (wrapped) |
| POST | `/api/calendar/log-entries/` | Create time entry | Catalog §4.1 (body + response) |
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry | Catalog §4.2 |
| DELETE | `/api/calendar/log-entries/{id}/` | Delete time entry | Catalog §4.3 |
| POST | `/api/calendar/log-entries/{id}/duplicate/` | Duplicate entry | Catalog §4.4 |

Request/response shapes: use catalog exactly. No extra query params (e.g. filter by project/task); catalog has only `date` for log-entries and week-bubble.

### Validation (from catalog)

- `end_time > start_time`; backend raises `INVALID_TIME_RANGE` (Catalog §4.2).
- Duplicate can return `MENTIONED_EMPLOYEE_NOT_FOUND:uuid` (Catalog §4.4).
No other validations invented.

### Auth

Per Catalog §2: frontend uses `access` token; backend `CookieTokenObtainPairView` / `CookieTokenRefreshView`. No new auth flows.

---

## 4. Data Schema

**Rule:** Do not invent tables or columns. Only entities and fields that appear in the API request/response shapes in the catalog.

### Inferred entities (from catalog payloads)

- **Time entry (log entry):** id (UUID), project_id, task_id, start_time, end_time, description, is_billable, entry_type, duration (computed or stored), mentioned_employees / attendees; overlap_message optional. Matches create/update/GET log-entries payloads (Catalog §3.3, §4.1, §4.2).
- **Project:** id, project_name, project_color, client_name, is_billable, is_active; nested tasks. Matches GET projects (Catalog §3.2) and log-entry response (Catalog §4.1).
- **Task:** id, task_name, is_active, is_deleted; project association. Matches GET projects and log-entry response.

Not in catalog: user-created task API, status field for time entry, employee/attendee table shape, week-bubble storage details. Do not add tables/columns for these; list under NEEDS CLARIFICATION if needed.

### PostgreSQL

The catalog does not define Django models or raw SQL schema. Schema above is inferred from API payloads only. Full DB schema (tables, indexes, constraints) must be taken from the backend codebase or backend docs, not invented here. NEEDS CLARIFICATION if a formal schema section is required.

---

## 5. NEEDS CLARIFICATION

### From requirement doc

- **Lower section (Figma):** Content and scope of summary/reporting area (§2.6); whether in scope for this doc.

### From API Mock Data Catalog (§6 and inline)

- JWT error payloads (token, refresh): normalize to unified `status/message/data` or keep SimpleJWT default shape?
- Log-entries responses: which of `total_minutes`, `overlap_message`, and nested fields are required long-term vs internal?
- Project/task color and metadata: should frontend depend on richer project color metadata in create/update responses?
- Partial update semantics for PUT log-entries (e.g. clearing fields).
- Duplicate endpoint: exact error payloads for each `ValueError` code beyond those mapped.
- Whether additional project/task flags exist server-side but are omitted from GET projects.

### From requirement vs catalog

- **User-created tasks:** Requirement says tasks can be "user-created"; catalog has GET projects (with tasks) and create log entry with `task_id`, but no "create task" or "create project" API. NEEDS CLARIFICATION: API for creating tasks (or confirm task creation is out of scope / Phase 2).
- **Status field:** Requirement and UI doc mention "status indicator" and "status in the form as per design"; catalog create/update and log-entry response do not list a "status" field. NEEDS CLARIFICATION: is status a future/Phase 2 field or is there an existing backend field not yet in the catalog?

### From frontend (existing components)

- If there is **no existing** calendar grid component (day/week grid with time axis and resizable blocks), or **no existing** list with drag-and-drop / entry card component in the repo: NEEDS CLARIFICATION — confirm whether to use only existing shadcn primitives (and which) or allow new composition; no new component invented in this doc.

### Missing story input

- Any user story that references a field, API, or UI element not present in the requirement doc or catalog should be listed here (e.g. "Story X expects Y; Y not defined in requirement or catalog").
