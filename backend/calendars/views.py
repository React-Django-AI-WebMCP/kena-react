"""
Calendar API views. Catalog §3–4.
"""
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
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


class ProjectsView(APIView):
    """GET /api/calendar/projects — Catalog §3.2."""

    def get(self, request):
        qs = Project.objects.filter(is_active=True).prefetch_related("tasks")
        serializer = GetProjectsProjectSerializer(qs, many=True)
        return api_response(
            data=serializer.data,
            message="Projects fetched successfully",
            status_code=200,
        )


class LogEntriesViewSet(viewsets.ViewSet):
    """POST/PUT/DELETE /api/calendar/log-entries/ — Catalog §4."""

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
        entry.save()
        return api_response(
            data=time_entry_response_payload(entry),
            message="Time entry updated successfully",
            status_code=200,
        )

    def destroy(self, request, pk=None):
        entry = get_object_or_404(TimeEntry, pk=pk)
        entry.delete()
        return api_response(
            data=None,
            message="Time entry deleted successfully",
            status_code=200,
        )
