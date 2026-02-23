# Epic: Time Tracker (Calendar Module)

## Goal

Enable users to add time entries with all required details (project, task, date, times, description, billable) and to view and manage them in list and calendar views, including simple drag-and-drop.

## In Scope

- **Time entry CRUD:** Add, edit, and delete time entries with confirmation before delete.
- **Time entry data:** Project (fixed list), task (fixed + user-created, under project), date, start time, end time, total hours, description (max 150 chars, variable), billable; no default date/time.
- **Time calculation:** Compute total hours from start/end time; if user changes total hours, update start or end time accordingly.
- **Views:** List view (entries grouped by project/task or “Unassigned”) and calendar view (daily/weekly grid with duration and placement).
- **List view UI:** Entry row/card showing project, task, date, time range, total hours, billable indicator, status indicator (as per design); control (e.g. ellipsis) for Edit, Delete, Duplicate; drag handle; drop zones/highlighting when dragging (simple).
- **Calendar view UI:** Day-of-week headers, time axis, date labels per column, current day highlighted; time entry blocks with duration and project/task (and optionally hours), with resize handles; dedicated area for unassigned/unscheduled items with drag handles; control to add time entry (e.g. “+ Add Time Entry”).
- **Navigation:** Date picker, previous/next period, “Today”, and way to switch between Day / Week / Month (or equivalent).
- **Filtering:** Filter time entries by project and by task only.
- **Add/Edit UX:** Modal or side panel titled “Add Time Entry” or “Edit Time Entry” with fields: Project, Task, Date, Start time, End time, Total hours, Description, Billable, status as per design; Cancel and Save.
- **Confirmations:** Confirmation dialog for delete (title, message, Cancel, Delete with destructive styling).

## Out of Scope

- Status-based restrictions on editing or deleting time entries (Phase 2).
- Filters other than project and task (no date range, user, status, or billable in this phase).
- Complex drag-and-drop behavior (detailed visual feedback for valid/invalid drop targets, date-range or project rules for drops).

## NEEDS CLARIFICATION

- **Lower section (Figma):** Required content for the lower section that appears to show summary or reporting (e.g. total hours per project, billable vs non-billable, weekly/monthly totals) and whether that section is in scope for this epic.
