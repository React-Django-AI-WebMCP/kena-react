# Backend (Django)

Django API for the calendar/time-tracker. Mounted under `/api`; calendar endpoints under `/api/calendar/`.

## Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Optional: create a superuser and seed sample projects/tasks so the frontend dropdowns have data:

```bash
python manage.py createsuperuser
python manage.py seed_calendar   # creates sample project + tasks (idempotent)
```

## API (from API Mock Data Catalog)

- **GET** `/api/calendar/projects` — Projects and tasks for dropdowns (§3.2).
- **POST** `/api/calendar/log-entries/` — Create time entry (§4.1).
- **PUT** `/api/calendar/log-entries/{id}/` — Update time entry (§4.2). Validation: `end_time > start_time`; invalid range returns 400 with code `INVALID_TIME_RANGE`.
- **DELETE** `/api/calendar/log-entries/{id}/` — Delete time entry (§4.3).

Responses use the unified wrapper: `{ "status", "message", "data" }`.

## Project layout

- `config/` — Django project (settings, root urls).
- `calendars/` — App: models (Project, Task, TimeEntry, Attendee), serializers, views, URLs.
