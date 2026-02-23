"""
Calendar API views. Catalog §3–4.
"""
from collections import defaultdict
from datetime import date, timedelta, datetime

from django.utils import timezone
from rest_framework import serializers, viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.request import Request
from django.conf import settings
from django.shortcuts import get_object_or_404

from .models import Project, Task, TimeEntry, Attendee
from .serializers import (
    GetProjectsProjectSerializer,
    CreateTimeEntrySerializer,
    UpdateTimeEntrySerializer,
)
from .responses import api_response


def time_entry_response_payload(entry: TimeEntry) -> dict:
    """Build Catalog §4.1 create/update response data from a TimeEntry."""
    icon = entry.project.project_color
    return {
        "id": str(entry.id),
        "description": entry.description or "",
        "start_time": entry.start_time.isoformat(),
        "end_time": entry.end_time.isoformat(),
        "duration": entry.duration_minutes,
        "entry_type": entry.entry_type,
        "is_billable": entry.is_billable,
        "project": {
            "id": str(entry.project.id),
            "name": entry.project.project_name,
            "projectColor": {
                "icon_color": icon,
                "background_color": _hex_to_light_bg(icon),
            },
            "billable": entry.project.is_billable,
            "icon_color": icon,
            "background_color": _hex_to_light_bg(icon),
            "client_name": entry.project.client_name or "",
        },
        "task": {
            "id": str(entry.task.id),
            "name": entry.task.task_name,
        },
        "attendees": [
            {"id": str(a.id), "name": a.name}
            for a in entry.mentioned_employees.all()
        ],
    }


def _hex_to_light_bg(hex_color: str) -> str:
    """Placeholder: return a light background for a hex color."""
    if not hex_color or len(hex_color) < 7:
        return "#EEF2FF"
    return "#EEF2FF"


def _parse_date_param(request: Request, param: str = "date"):
    """Parse required query param date=YYYY-MM-DD. Returns (date, error_response)."""
    value = request.query_params.get(param)
    if not value:
        return None, Response(
            {"detail": f"Missing required query parameter: {param}"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        parsed = datetime.strptime(value, "%Y-%m-%d").date()
        return parsed, None
    except ValueError:
        return None, Response(
            {"detail": f"Invalid date format. Use YYYY-MM-DD."},
            status=status.HTTP_400_BAD_REQUEST,
        )


def _week_range(day: date):
    """Return (week_start Monday, week_end Sunday) for the week containing day."""
    week_start = day - timedelta(days=day.weekday())
    week_end = week_start + timedelta(days=6)
    return week_start, week_end


DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]


class WeekBubbleView(APIView):
    """GET /api/calendar/week-bubble?date=YYYY-MM-DD — Catalog §3.1."""

    def get(self, request):
        day, err = _parse_date_param(request)
        if err is not None:
            return err
        week_start, week_end = _week_range(day)
        entries = TimeEntry.objects.filter(
            start_time__date__gte=week_start,
            start_time__date__lte=week_end,
        )
        daily_minutes = defaultdict(int)
        for e in entries:
            d = e.start_time.date()
            daily_minutes[d] += e.duration_minutes
        today = timezone.localdate()
        week_day_data = []
        total_clocked = 0.0
        for i in range(7):
            d = week_start + timedelta(days=i)
            minutes = daily_minutes.get(d, 0)
            hours = round(minutes / 60.0, 2)
            total_clocked += hours
            if d == today:
                variant = "today"
            elif d < today:
                variant = "finished"
            else:
                variant = "default"
            week_day_data.append({
                "day": DAY_LETTERS[i],
                "date": d.strftime("%Y-%m-%d"),
                "variant": variant,
                "daily_clocked_hours": hours,
            })
        # employee_id: use request.user when authenticated; placeholder otherwise (Catalog §3.1)
        if request.user.is_authenticated and getattr(request.user, "id", None) is not None:
            employee_id = str(request.user.id)
        else:
            employee_id = settings.CALENDAR_ANONYMOUS_EMPLOYEE_ID
        data = {
            "week_day_data": week_day_data,
            "total_clocked_hours": round(total_clocked, 2),
            "employee_id": employee_id,
        }
        return api_response(
            data=data,
            message="Clocked hours fetched successfully",
            status_code=200,
        )


class ProjectsView(APIView):
    """GET /api/calendar/projects — Catalog §3.2. Used by list view for filter options."""

    def get(self, request):
        qs = Project.objects.filter(is_active=True).prefetch_related("tasks")
        serializer = GetProjectsProjectSerializer(qs, many=True)
        return api_response(
            data=serializer.data,
            message="Projects fetched successfully",
            status_code=200,
        )


def _build_log_entries_response(week_start: date, week_end: date) -> dict:
    """Build Catalog §3.3 response: week_total_hours, days with projects and log_entries."""
    entries = TimeEntry.objects.filter(
        start_time__date__gte=week_start,
        start_time__date__lte=week_end,
    ).select_related("project", "task").order_by("start_time")
    # by_day[date][project_id] = list of TimeEntry
    by_day = defaultdict(lambda: defaultdict(list))
    for e in entries:
        d = e.start_time.date()
        by_day[d][e.project_id].append(e)
    days_out = []
    week_total_minutes = 0
    for d in sorted(by_day.keys()):
        day_total_minutes = 0
        projects_out = []
        for project_id, day_entries in by_day[d].items():
            project = day_entries[0].project
            icon = project.project_color or "#4F46E5"
            bg = _hex_to_light_bg(icon)
            tasks_seen = {}
            log_entries_out = []
            proj_minutes = 0
            for e in day_entries:
                proj_minutes += e.duration_minutes
                tasks_seen[e.task_id] = {"id": str(e.task.id), "name": e.task.task_name}
                log_entries_out.append({
                    "id": str(e.id),
                    "description": e.description or "",
                    "start_time": e.start_time.isoformat(),
                    "end_time": e.end_time.isoformat(),
                    "time_entry_id": str(e.id),
                    "overlap_message": None,
                    "is_billable": e.is_billable,
                    "task": {"id": str(e.task.id), "name": e.task.task_name},
                })
            day_total_minutes += proj_minutes
            projects_out.append({
                "id": str(project.id),
                "name": project.project_name,
                "client_name": project.client_name or "",
                "icon_color": icon,
                "background_color": bg,
                "is_billable": project.is_billable,
                "tasks": list(tasks_seen.values()),
                "total_minutes": proj_minutes,
                "total_hours": round(proj_minutes / 60.0, 2),
                "log_entries": log_entries_out,
            })
        week_total_minutes += day_total_minutes
        days_out.append({
            "day": d.strftime("%Y-%m-%d"),
            "total_minutes": day_total_minutes,
            "total_hours": round(day_total_minutes / 60.0, 2),
            "overlap_message": None,
            "projects": projects_out,
        })
    return {
        "week_total_hours": round(week_total_minutes / 60.0, 2),
        "days": days_out,
    }


class LogEntriesViewSet(viewsets.ViewSet):
    """GET list by date; POST/PUT/DELETE — Catalog §3.3, §4."""

    def list(self, request):
        """GET /api/calendar/log-entries?date=YYYY-MM-DD — Catalog §3.3."""
        day, err = _parse_date_param(request)
        if err is not None:
            return err
        week_start, week_end = _week_range(day)
        data = _build_log_entries_response(week_start, week_end)
        return api_response(
            data=data,
            message="Log entries grouped by day and project fetched successfully",
            status_code=200,
        )

    def create(self, request):
        ser = CreateTimeEntrySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        project = get_object_or_404(Project, id=data["project_id"])
        task = get_object_or_404(Task, id=data["task_id"])
        if task.project_id != project.id:
            return Response(
                {"detail": "Task does not belong to project"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        entry = TimeEntry.objects.create(
            project=project,
            task=task,
            start_time=data["start_time"],
            end_time=data["end_time"],
            description=data.get("description", ""),
            is_billable=data.get("is_billable", False),
        )
        for uid in data.get("mentioned_employees", []):
            attendee = Attendee.objects.filter(id=uid).first()
            if attendee:
                entry.mentioned_employees.add(attendee)
        payload = time_entry_response_payload(entry)
        return api_response(
            data=payload,
            message="Time entry created successfully",
            status_code=201,
        )

    def update(self, request, pk=None):
        """PUT /api/calendar/log-entries/{id}/ — Catalog §4.2 (move/resize)."""
        entry = get_object_or_404(TimeEntry, pk=pk)
        ser = UpdateTimeEntrySerializer(data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        if "project_id" in data:
            entry.project = get_object_or_404(Project, id=data["project_id"])
        if "task_id" in data:
            entry.task = get_object_or_404(Task, id=data["task_id"])
        if "start_time" in data:
            entry.start_time = data["start_time"]
        if "end_time" in data:
            entry.end_time = data["end_time"]
        if "is_billable" in data:
            entry.is_billable = data["is_billable"]
        if "description" in data:
            entry.description = data["description"]
        if "mentioned_employees" in data:
            entry.mentioned_employees.set(
                Attendee.objects.filter(id__in=data["mentioned_employees"])
            )
        if entry.end_time <= entry.start_time:
            raise serializers.ValidationError(
                {"end_time": "end_time must be after start_time"},
                code="INVALID_TIME_RANGE",
            )
        entry.save()
        return api_response(
            data=time_entry_response_payload(entry),
            message="Time entry updated successfully",
            status_code=200,
        )

    def destroy(self, request, pk=None):
        """DELETE /api/calendar/log-entries/{id}/ — Catalog §4.3."""
        entry = get_object_or_404(TimeEntry, pk=pk)
        entry.delete()
        return api_response(
            data=None,
            message="Time entry deleted successfully",
            status_code=200,
        )
