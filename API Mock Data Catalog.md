### API Mock Data Catalog for `nexus-react` + `backend`

This document lists all backend APIs currently used by `nexus-react` and defines **JSON mock payloads** you can use for local mocking (e.g. MSW, static JSON files, or API gateway mocks).  
Shapes are derived strictly from `nexus-react` TypeScript types and Django serializers/views; no new fields are invented. Where details are missing, they are marked **NEEDS CLARIFICATION**.

---

### 1. Conventions

- **Base URL**: Frontend uses `env.VITE_API_BASE_URL`, which points to the backend `/api` prefix in Django (`config/urls.py`).
- **Response wrapper** (for most calendar APIs):
  - `status`: numeric HTTP status code.
  - `message`: human-readable message.
  - `data`: payload object (or `null`).
- **Mock file naming (suggested, not required)**:
  - `auth.token.post.200.json`, `calendar.week-bubble.get.200.json`, etc.
  - Keep one file per `(endpoint, method, status)` you care about.
- **IDs and timestamps**:
  - Use UUID-like strings for IDs.
  - Use ISO 8601 strings for datetimes and `YYYY-MM-DD` for dates, matching serializers/comments.

---

### 2. Auth APIs

#### 2.1 `POST /api/token/` – Obtain access token (login)

- **Frontend type**: `TokenObtainResponse` (`src/types/auth.ts`)
- **Request body shape (`LoginRequest`)**

```json
{
  "username": "jane.doe",
  "password": "password123!"
}
```

- **Mock success response (`auth.token.post.200.json`)**

```json
{
  "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock-access-token"
}
```

- **Notes**
  - Backend view: `CookieTokenObtainPairView` (`core/jwt_views.py`) removes `refresh` from JSON and sets it as an httpOnly cookie.
  - For pure JSON mocks, you typically **skip** the cookie behavior; front-end only cares about `access`.
  - **NEEDS CLARIFICATION**: exact JWT claims and expiration are backend-config dependent.

#### 2.2 `POST /api/token/refresh/` – Refresh access token

- **Frontend type**: `TokenRefreshResponse`
- **Backend view**: `CookieTokenRefreshView`
- **Request body (fallback when no cookie; optional in browser context)**

```json
{
  "refresh": "mock-refresh-token"
}
```

- **Mock success response (`auth.token-refresh.post.200.json`)**

```json
{
  "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock-access-token-refreshed"
}
```

- **Notes**
  - In real usage, refresh token is usually taken from cookie; for JSON mocks, body-based refresh is enough.
  - **NEEDS CLARIFICATION**: error payload shape for expired/invalid refresh token (backend uses SimpleJWT defaults, not the unified `APIResponse`).

#### 2.3 `GET /api/me/` – Current authenticated user

- **Frontend type**: `AuthUser` (via `MeApiResponse` → transform in `authApi`)
- **Backend view**: `MeView` (`core/views.py`)

- **Mock success response (`auth.me.get.200.json`)**

```json
{
  "id": "a4b01a4c-bb3d-4c1a-94a0-5d8f1704f001",
  "username": "jane.doe",
  "name": "Jane Doe",
  "email": "jane.doe@example.com"
}
```

- **Notes**
  - Frontend maps this to `AuthUser` and **ignores** `email` for now.
  - Backend guarantees the keys exist but `name`/`email` may be empty strings.

---

### 3. Calendar APIs

All of these are mounted under `config/urls.py`:

- `path("api/calendar/", include("calendars.urls"))`
- `calendars/urls.py` registers:
  - `DefaultRouter` with `log-entries` and `projects`.
  - `path("week-bubble/", WeekBubbleView.as_view(), name="week-bubble")`.

#### 3.1 `GET /api/calendar/week-bubble?date=YYYY-MM-DD`

- **Frontend type**: `WeekBubbleApiResponse` → transformed to `WeekBubbleResponse` (`calendarApi.ts`).
- **Backend serializer**: `WeekBubbleResponseSerializer`.

- **Mock success response (`calendar.week-bubble.get.200.json`)**

```json
{
  "status": 200,
  "message": "Clocked hours fetched successfully",
  "data": {
    "week_day_data": [
      {
        "day": "M",
        "date": "2026-02-16",
        "variant": "finished",
        "daily_clocked_hours": 7.5
      },
      {
        "day": "T",
        "date": "2026-02-17",
        "variant": "inProgress",
        "daily_clocked_hours": 3.0
      }
    ],
    "total_clocked_hours": 10.5,
    "employee_id": "a4b01a4c-bb3d-4c1a-94a0-5d8f1704f001"
  }
}
```

- **Notes**
  - `variant` must be one of: `default`, `today`, `finished`, `inProgress`, `unfinished`, `holiday`.
  - Frontend converts `daily_clocked_hours` to `"HH:mm"` strings and calculates `week_start`/`week_end` from the dates.

#### 3.2 `GET /api/calendar/projects`

- **Frontend type**: `ProjectsApiResponse` → `ProjectTaskApiProject[]`.
- **Backend serializer**: `GetProjectsProjectSerializer` / `GetProjectsTaskSerializer`.
- **Mock success response (`calendar.projects.get.200.json`)**

```json
{
  "status": 200,
  "message": "Projects fetched successfully",
  "data": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "project_name": "Internal Platform",
      "project_color": "#4F46E5",
      "client_name": "Aubergine Labs",
      "is_billable": false,
      "is_active": true,
      "tasks": [
        {
          "id": "22222222-2222-2222-2222-222222222222",
          "task_name": "Calendar integration",
          "is_active": true,
          "is_deleted": false
        },
        {
          "id": "33333333-3333-3333-3333-333333333333",
          "task_name": "Refactor time entry service",
          "is_active": true,
          "is_deleted": false
        }
      ]
    }
  ]
}
```

- **Notes**
  - Frontend expects exactly this `data: ProjectTaskApiProject[]` shape.
  - **NEEDS CLARIFICATION**: whether additional project/task flags exist server-side but are intentionally omitted from this API.

#### 3.3 `GET /api/calendar/log-entries?date=YYYY-MM-DD`

- **Frontend type**: `LogEntriesWrappedResponse | LogEntriesApiResponse`
  - If wrapped: `{ status, message, data }`.
  - If bare: `{ week_total_hours, days }`.
- **Backend serializer**: `LogEntriesResponseSerializer`.

For mocks, prefer the **wrapped** response to align with `APIResponse.success`.

- **Mock success response (`calendar.log-entries.get.200.json`)**

```json
{
  "status": 200,
  "message": "Log entries grouped by day and project fetched successfully",
  "data": {
    "week_total_hours": 38.0,
    "days": [
      {
        "day": "2026-02-17",
        "total_minutes": 450,
        "total_hours": 7.5,
        "overlap_message": null,
        "projects": [
          {
            "id": "11111111-1111-1111-1111-111111111111",
            "name": "Internal Platform",
            "client_name": "Aubergine Labs",
            "icon_color": "#4F46E5",
            "background_color": "#EEF2FF",
            "is_billable": false,
            "tasks": [
              {
                "id": "22222222-2222-2222-2222-222222222222",
                "name": "Calendar integration"
              }
            ],
            "total_minutes": 450,
            "total_hours": 7.5,
            "log_entries": [
              {
                "id": "44444444-4444-4444-4444-444444444444",
                "description": "Implement calendar week bubble",
                "start_time": "2026-02-17T09:00:00+00:00",
                "end_time": "2026-02-17T16:30:00+00:00",
                "time_entry_id": "44444444-4444-4444-4444-444444444444",
                "overlap_message": null,
                "is_billable": false,
                "task": {
                  "id": "22222222-2222-2222-2222-222222222222",
                  "name": "Calendar integration"
                }
              }
            ]
          }
        ]
      }
    ]
  }
}
```

- **Notes**
  - Frontend `LogEntriesApiResponse` is a **subset** of this shape (`week_total_hours` + `days` with `projects`), and will ignore extra fields like `total_minutes` or `overlap_message`.
  - **NEEDS CLARIFICATION**: exact set of required vs optional fields inside `log_entries` beyond what `LogEntryApi` defines.

---

### 4. Time Entry Mutations (Log Entries)

All of these hit the `LogEntriesViewSet` in `calendars/views.py`.

#### 4.1 `POST /api/calendar/log-entries/` – Create time entry

- **Frontend request type**: `CreateLogEntryRequest`
- **Backend request serializer**: `CreateTimeEntrySerializer`
- **Frontend response type**: `CreateLogEntryApiResponse`
- **Backend response serializer**: `CreateTimeEntryResponseSerializer`

- **Mock request body (`calendar.log-entries.post.request.json`)**

```json
{
  "project_id": "11111111-1111-1111-1111-111111111111",
  "task_id": "22222222-2222-2222-2222-222222222222",
  "start_time": "2026-02-17T09:00:00+00:00",
  "end_time": "2026-02-17T11:00:00+00:00",
  "is_billable": true,
  "description": "Pairing on calendar integration",
  "mentioned_employees": [
    "55555555-5555-5555-5555-555555555555"
  ]
}
```

- **Mock success response (`calendar.log-entries.post.201.json`)**

```json
{
  "status": 201,
  "message": "Time entry created successfully",
  "data": {
    "id": "44444444-4444-4444-4444-444444444444",
    "description": "Pairing on calendar integration",
    "start_time": "2026-02-17T09:00:00+00:00",
    "end_time": "2026-02-17T11:00:00+00:00",
    "duration": 120,
    "entry_type": "manual",
    "is_billable": true,
    "project": {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Internal Platform",
      "projectColor": {
        "icon_color": "#4F46E5",
        "background_color": "#EEF2FF"
      },
      "billable": true,
      "icon_color": "#4F46E5",
      "background_color": "#EEF2FF",
      "client_name": "Aubergine Labs"
    },
    "task": {
      "id": "22222222-2222-2222-2222-222222222222",
      "name": "Calendar integration"
    },
    "attendees": [
      {
        "id": "55555555-5555-5555-5555-555555555555",
        "name": "Pair Partner"
      }
    ]
  }
}
```

- **Notes**
  - Frontend `CreateLogEntryData` currently models a **subset** of this (`id`, `description`, `start_time`, `end_time`, `duration`, `entry_type`, `is_billable`, `overlap_message?`).
  - Extra `project`, `task`, and `attendees` fields are safe to include in mocks; FE can ignore them.

#### 4.2 `PUT /api/calendar/log-entries/{id}/` – Update time entry

- **Frontend request type**: `UpdateLogEntryRequest`
- **Backend request serializer**: `UpdateTimeEntrySerializer`
- **Response**: same shape as create (success wrapper + `CreateTimeEntryResponseSerializer`).

- **Mock request body (`calendar.log-entries.put.request.json`)**

```json
{
  "project_id": "11111111-1111-1111-1111-111111111111",
  "task_id": "22222222-2222-2222-2222-222222222222",
  "start_time": "2026-02-17T10:00:00+00:00",
  "end_time": "2026-02-17T12:00:00+00:00",
  "is_billable": false,
  "description": "Updated description",
  "mentioned_employees": []
}
```

- **Mock success response (`calendar.log-entries.put.200.json`)**

Same as the **create** response example, but with updated fields and HTTP `status: 200` and `message: "Time entry updated successfully"`.

- **Notes**
  - Backend enforces `end_time > start_time` and raises `INVALID_TIME_RANGE` on violation.
  - **NEEDS CLARIFICATION**: whether any partial update semantics beyond serializer definition are applied (e.g., clearing fields).

#### 4.3 `DELETE /api/calendar/log-entries/{id}/` – Delete time entry

- **Frontend type**: mutation returns `void`.
- **Backend response**: `APIResponse.success(data=None, message="Time entry deleted successfully", status_code=200)`.

- **Mock success response (`calendar.log-entries.delete.200.json`)**

```json
{
  "status": 200,
  "message": "Time entry deleted successfully",
  "data": null
}
```

- **Notes**
  - Frontend does not require a body; mock can be empty or use this unified shape.

#### 4.4 `POST /api/calendar/log-entries/{id}/duplicate/` – Duplicate time entry

- **Frontend request type**: `DuplicateLogEntryRequest` (all fields optional).
- **Backend request serializer**: `UpdateTimeEntrySerializer` reused for overrides.
- **Response**: same shape as create (created entry), with `status: 201`.

- **Mock request body (`calendar.log-entries.duplicate.post.request.json`)**

```json
{
  "start_time": "2026-02-18T09:00:00+00:00",
  "end_time": "2026-02-18T11:00:00+00:00",
  "description": "Duplicate of previous entry with new date"
}
```

- **Mock success response (`calendar.log-entries.duplicate.post.201.json`)**

Same structure as **create** response, with:

- New `id`.
- New `start_time` / `end_time`.
- `message`: `"Time entry duplicated successfully"`.
- `status`: `201`.

- **Notes**
  - Backend may return validation errors like `MENTIONED_EMPLOYEE_NOT_FOUND:uuid` encoded in `ValueError`; these are mapped to `error_code` and `message`.
  - **NEEDS CLARIFICATION**: exact error payloads for each `ValueError` code beyond the ones explicitly mapped.

---

### 5. Health / Readiness (Optional for Frontend Integration)

These endpoints are not currently wired into `nexus-react` RTK Query, but are useful for local mocks.

#### 5.1 `GET /health/` – Health check

- **Backend view**: `HealthCheckView`

```json
{
  "status": "healthy",
  "service": "django-backend"
}
```

#### 5.2 `GET /ready/` – Readiness check

- **Backend view**: `ReadinessCheckView`

```json
{
  "status": "ready",
  "checks": {
    "database": true,
    "cache": true
  }
}
```

---

### 6. Gaps / NEEDS CLARIFICATION

- **Error payloads for JWT endpoints** (`/api/token/`, `/api/token/refresh/`, `/api/token/verify/`):
  - Backend currently uses SimpleJWT defaults (e.g. `{"detail": "...", "code": "..."}`) instead of the unified `APIResponse` wrapper.
  - **NEEDS CLARIFICATION**: should mocks and FE error handling normalize these into the same `status/message/data` shape?
- **Extra fields in log-entries responses**:
  - Backend serializers expose `total_minutes`, `overlap_message`, and raw `log_entries` maps; TS types in `nexus-react` only partially model these.
  - **NEEDS CLARIFICATION**: which of these fields are required for long-term frontend behavior vs considered internal.
- **Project/task color and metadata**:
  - `ProjectSerializer` vs `GetProjectsProjectSerializer` differ from the simplified TS types in `services/api/types.ts`.
  - **NEEDS CLARIFICATION**: whether FE should depend on the richer project color metadata in the create/update responses or only the minimal IDs/names.

