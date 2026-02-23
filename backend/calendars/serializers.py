"""
Serializers for calendar APIs. Shapes from API Mock Data Catalog.
"""
from rest_framework import serializers
from .models import Project, Task, TimeEntry, Attendee


# ----- GET /api/calendar/projects (Catalog §3.2) -----

class GetProjectsTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ["id", "task_name", "is_active", "is_deleted"]


class GetProjectsProjectSerializer(serializers.ModelSerializer):
    tasks = GetProjectsTaskSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = [
            "id", "project_name", "project_color", "client_name",
            "is_billable", "is_active", "tasks",
        ]


# ----- POST /api/calendar/log-entries/ (Catalog §4.1) -----

class CreateTimeEntrySerializer(serializers.Serializer):
    project_id = serializers.UUIDField()
    task_id = serializers.UUIDField()
    start_time = serializers.DateTimeField()
    end_time = serializers.DateTimeField()
    is_billable = serializers.BooleanField(default=False)
    description = serializers.CharField(required=False, allow_blank=True, default="")
    mentioned_employees = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        default=list,
    )

    def validate(self, attrs):
        if attrs["end_time"] <= attrs["start_time"]:
            raise serializers.ValidationError(
                {"end_time": "end_time must be after start_time"},
                code="INVALID_TIME_RANGE",
            )
        return attrs


# ----- PUT /api/calendar/log-entries/{id}/ (Catalog §4.2) -----

class UpdateTimeEntrySerializer(serializers.Serializer):
    project_id = serializers.UUIDField(required=False)
    task_id = serializers.UUIDField(required=False)
    start_time = serializers.DateTimeField(required=False)
    end_time = serializers.DateTimeField(required=False)
    is_billable = serializers.BooleanField(required=False)
    description = serializers.CharField(required=False, allow_blank=True)
    mentioned_employees = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
    )

    def validate(self, attrs):
        start = attrs.get("start_time")
        end = attrs.get("end_time")
        if start is not None and end is not None and end <= start:
            raise serializers.ValidationError(
                {"end_time": "end_time must be after start_time"},
                code="INVALID_TIME_RANGE",
            )
        return attrs


# ----- Create/Update response (Catalog §4.1) — payload built in views -----
