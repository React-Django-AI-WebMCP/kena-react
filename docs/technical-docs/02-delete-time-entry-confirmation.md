# Technical Document: Delete Time Entry with Confirmation

**User story:** As a user, I want to delete a time entry only after confirming in a dialog so that I can remove incorrect entries without accidental deletion.

Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

Source: [combined-requirement-and-ui-documentation.md](../combined-requirement-and-ui-documentation.md) (§1.1 Delete, §2.2, §2.5), [API Mock Data Catalog](../../API%20Mock%20Data%20Catalog.md). No invention.

---

## 1. Scope Boundary

### In scope (this story only)

- User can trigger delete for a time entry (e.g. from list view ellipsis menu) (requirement §2.2).
- Before deletion, the system shows a confirmation dialog with a clear title (e.g. "Confirm deletion"), message (e.g. "Are you sure you want to delete this time entry?"), Cancel button, and Delete button (Delete visually distinct as destructive) (§2.5).
- On Cancel: dialog closes; entry is not deleted.
- On Delete: time entry is removed; dialog closes.
- Backend: DELETE `/api/calendar/log-entries/{id}/` (Catalog §4.3).

### Out of scope (this story)

- Add, edit, duplicate, list/calendar layout, filter, navigation, drag-and-drop.
- Status-based delete restrictions (Phase 2).

### Boundary rule

Only catalog APIs and shapes. No new endpoints or fields.

---

## 2. Frontend Blueprint

**Stack:** React; project structure; RTK Query; types from catalog. Base URL: `env.VITE_API_BASE_URL` (Catalog §1).

### Screens / views

- Delete confirmation: dialog only. Triggered from list (or calendar) entry action; entry point for that action is defined in list/calendar story.

### Data flow (catalog only)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| DELETE | `/api/calendar/log-entries/{id}/` | Delete time entry (Catalog §4.3). |

Response: `{ status: 200, message: "Time entry deleted successfully", data: null }` (Catalog §4.3).

### UI components (existing only)

- **Confirmation dialog:** Existing AlertDialog or Dialog. Title and message per §2.5. Actions: Cancel, Delete (destructive styling). No new primitives.

---

## 3. Backend Blueprint

**Base:** Django; calendar URLs per Catalog §3.

### Endpoints (this story)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| DELETE | `/api/calendar/log-entries/{id}/` | Delete time entry (Catalog §4.3). |

Response shape: catalog only. Backend view: `LogEntriesViewSet` (Catalog §4).

---

## 4. Data Schema

**Rule:** Only entities/fields from catalog used by this story.

### Relevant to this story

- **Time entry (log entry):** id (needed to call DELETE). No other fields required for delete payload; backend returns success wrapper only (Catalog §4.3).

Full DB schema: from backend codebase; not defined here.

---

## 5. NEEDS CLARIFICATION

- **Delete from calendar view:** Requirement doc specifies list ellipsis for Edit/Delete/Duplicate; whether delete is also available from calendar view (e.g. block context menu) is not defined. NEEDS CLARIFICATION if calendar delete is in scope.
