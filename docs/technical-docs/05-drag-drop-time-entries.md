# Technical Document: Drag and Drop Time Entries (List and Calendar)

**User story:** As a user, I want to drag time entries between project/task in the list, between time slots or days on the calendar, from unassigned onto the calendar, and resize entry blocks on the calendar so that I can reorganize and adjust time without re-entering.

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source: [combined-requirement-and-ui-documentation.md](../combined-requirement-and-ui-documentation.md) (§1.1 Drag and drop, §2.2, §2.3), [API Mock Data Catalog](../../API%20Mock%20Data%20Catalog.md). No invention.

---

## 1. Scope Boundary

### In scope (this story only)

- **List view:** Drag a time entry from one project/task to another; drag handle on each entry; visible drop zones or highlighting when dragging (simple) (§1.1, §2.2).
- **Calendar view:** Drag a time entry between time slots or days; drag unassigned/unscheduled items onto the calendar; resize time entry blocks (e.g. drag handles) to change duration (§1.1, §2.3).
- Keep simple: no detailed visual feedback for valid/invalid drop targets; no date-range or project rules for drops (requirement: "skip for now, keep it simple").
- Backend: moving or resizing updates the entry via PUT `/api/calendar/log-entries/{id}/` (Catalog §4.2). Request body: `UpdateLogEntryRequest` (project_id, task_id, start_time, end_time, is_billable, description, mentioned_employees).

### Out of scope (this story)

- Add/Edit form, delete confirmation, filter logic, navigation logic. List/calendar layout and entry rendering are in list-view and calendar-view stories.
- Complex drag-and-drop (valid/invalid feedback, date-range or project rules) — Phase 2.

### Boundary rule

Only catalog APIs and shapes. No new endpoints or fields.

---

## 2. Frontend Blueprint

**Stack:** React; project structure; RTK Query; types from catalog. Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- Same Time Tracker page (list view and calendar view); this story adds drag-and-drop and resize behavior to entries/blocks already rendered there.

### Data flow (catalog only)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry after move or resize (Catalog §4.2). |
| GET | `/api/calendar/log-entries?date=YYYY-MM-DD` | Re-fetch or invalidate after update (Catalog §3.3). |
| GET | `/api/calendar/projects` | Project/task list for list-view drop targets (Catalog §3.2). |

- **PUT update:** Body `UpdateLogEntryRequest`: `project_id`, `task_id`, `start_time`, `end_time`, `is_billable`, `description`, `mentioned_employees`. When user drops in list: update project_id/task_id; when user drops in calendar or resizes: update start_time/end_time (and optionally project_id/task_id if dropping on another project/task). Response same as create (Catalog §4.2).
- Backend enforces `end_time > start_time`; raises `INVALID_TIME_RANGE` (Catalog §4.2).

### UI components (existing only)

- **List:** Drag handle on entry; drop zones or highlighting when dragging (simple). Reuse list/entry components from list-view story; add drag-and-drop behavior. If no existing list-with-drag-and-drop, see NEEDS CLARIFICATION.
- **Calendar:** Draggable entry blocks; drop targets (time slots/days); resize handles on blocks; unassigned area items draggable onto calendar. Reuse calendar grid/block components from calendar-view story; add drag/resize behavior. If no existing resizable-block or drop-target behavior, see NEEDS CLARIFICATION.

---

## 3. Backend Blueprint

**Base:** Django; calendar URLs per Catalog §3.

### Endpoints (this story)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| PUT | `/api/calendar/log-entries/{id}/` | Update time entry (move or resize) (Catalog §4.2). |

Request/response shapes: catalog only. Validation: `end_time > start_time`; `INVALID_TIME_RANGE` on violation.

---

## 4. Data Schema

**Rule:** Only entities/fields from catalog used by this story.

### Relevant to this story

- **Time entry (log entry):** id, project_id, task_id, start_time, end_time, description, is_billable, mentioned_employees (Catalog §4.2). Moving updates project_id/task_id and/or start_time/end_time; resizing updates start_time or end_time.

Full DB schema: from backend codebase; not defined here.

---

## 5. NEEDS CLARIFICATION

- **Unassigned drop onto calendar:** Requirement says "drag unassigned/unscheduled items onto the calendar"; catalog has no separate API for "unassigned" entries. Does drop create a new entry (POST) or move an existing one (PUT)? If create, use POST `/api/calendar/log-entries/` with new start_time/end_time/project_id/task_id; if move, which entry id? NEEDS CLARIFICATION.
- **List/calendar drag components:** If no existing list-with-drag-and-drop or calendar resizable-block/drop-target: confirm whether to use only existing primitives or allow new composition; no new component invented in this doc.
- **Partial update (PUT):** Catalog §4.2 — partial update semantics (e.g. sending only start_time/end_time on resize) — NEEDS CLARIFICATION.
