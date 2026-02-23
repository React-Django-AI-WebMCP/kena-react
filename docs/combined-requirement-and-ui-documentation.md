# Combined Requirement & UI Documentation

**Module description:** This is a calendar module of the existing Nexus app. Users can use this module to add time entries with all the required details. The module also has drag-and-drop functionality. Design reference: [02.1 Time Tracker — Nexus](https://www.figma.com/design/4Qf2rnpZ0qrOpR6vilPUQ3/02.1-Time-Tracker---Nexus?node-id=12568-210659&m=dev).

---

## 1. Functional Requirements (WHAT the system must do)

### 1.1 Time entry management

- **Add time entry:** The system shall let users create new time entries with: project, task, date, start time, end time, total hours, description, and billable status.
  - Projects are chosen from a fixed list. Tasks are from a fixed list and can also be user-created; tasks belong to a project.
  - Description has a maximum length of 150 characters (this limit is a variable and prone to change). There is no default date or time for new entries.
- **Edit time entry:** The system shall let users change existing time entries (same set of details).
  - **Phase 2:** Status-based restrictions on editing (e.g. approved or submitted entries) are out of scope for the current phase.
- **Delete time entry:** The system shall let users remove time entries, with a confirmation step before deletion.
  - **Phase 2:** Status-based restrictions on deleting are out of scope for the current phase.
- **View time entries:** The system shall show time entries in at least a list view and a calendar view (list with key details; calendar as a daily/weekly grid with duration and placement).
- **Drag and drop:** The system shall support (keep simple for current phase):
  - Dragging a time entry from one project/task to another (list view).
  - Dragging a time entry between time slots or days in the calendar.
  - Dragging unassigned/unscheduled items onto the calendar.
  - Resizing time entry blocks on the calendar (e.g. drag handles) to change duration.
- **Time calculation:** The system shall compute total hours from start and end time; if total hours are changed by the user, the system shall update start or end time accordingly.
- **Filtering:** The system shall let users filter time entries by project and by task only (no date range, user, status, or billable filters in current phase).
- **Navigation:** The system shall let users move between time periods in the calendar (e.g. previous/next week, jump to today).

### 1.2 UI interactions

- **Modal/panel:** Adding and editing time entries shall use a modal or side panel.
- **Confirmations:** Destructive actions (e.g. delete time entry) shall use a confirmation dialog.

---

## 2. UI Documentation (WHAT is visible and interactable)

### 2.1 General layout and navigation

- **Main views:** List-based view (entries by project/task) and calendar grid view.
- **Calendar navigation:** Date picker; previous/next period controls; “Today” control; way to switch between Day / Week / Month (or equivalent) views.
- **Search/filter:** A visible search or filter control (e.g. top bar) for narrowing entries by project and task.

### 2.2 Time entry list view

- **Structure:** Entries grouped (e.g. by project/task or “Unassigned”).
- **Entry row/card:** Visible elements include: project name, task name, date, time range (start–end), total hours, billable indicator, status indicator (as shown in the current design).
- **Actions:** A control (e.g. ellipsis menu) that exposes actions such as Edit, Delete, Duplicate.
- **Drag and drop:** A drag handle on each entry; visible drop zones or highlighting when dragging (keep simple for current phase).

### 2.3 Calendar view

- **Grid:** Day-of-week headers; time axis (e.g. hours); date labels per column; current day visually highlighted.
- **Time entry blocks:** Blocks for each entry showing duration; typically project/task (and optionally hours). Resize handles on blocks to change duration.
- **Unassigned/unscheduled:** A dedicated area (e.g. sidebar) listing unassigned tasks or unscheduled entries that can be dragged onto the calendar, with drag handles.
- **Add entry:** A visible control (e.g. “+ Add Time Entry”) to open the add-time-entry flow.

### 2.4 Time entry form (modal/panel)

- **Title:** “Add Time Entry” or “Edit Time Entry” as appropriate.
- **Fields (visible and editable unless noted):** Project (selection); Task (selection); Date (date picker); Start time; End time; Total hours (calculated, possibly editable); Description (multi-line, max 150 characters, limit variable); Billable (checkbox/toggle). Status in the form as shown in the current design.
- **Actions:** Cancel (closes without saving); Save (saves and closes).

### 2.5 Confirmation dialogs

- **Delete:** A dialog with a clear title (e.g. “Confirm deletion”), message (e.g. “Are you sure you want to delete this time entry?”), and Cancel and Delete actions (Delete visually distinct as destructive).

### 2.6 Lower section (Figma)

- The Figma design includes a lower section that appears to show summary or reporting.
  - **NEEDS CLARIFICATION:** Required content (e.g. total hours per project, billable vs non-billable, weekly/monthly totals) and whether this is in scope for this document.

---

## Appendix: Product owner clarifications (answered)

1. **Projects and tasks:** Projects are from a fixed list. Tasks are both fixed and user-created. Tasks belong to a project.
2. **Defaults and limits:** No default date/time for new entries. Description maximum length: 150 characters (variable, prone to change).
3. **Edit/delete rules:** Status-based restrictions on editing or deleting are deferred to Phase 2.
4. **Filters:** Currently project and task only.
5. **Statuses:** Keep as shown in the current design (no change).
6. **Drag and drop:** Keep simple for now; detailed visual feedback and date-range rules skipped for current phase.
7. **Reporting/summary:** Remain as NEEDS CLARIFICATION.
