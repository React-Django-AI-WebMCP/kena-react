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


# ----- GET /api/calendar/week-bubble (Catalog §3.1) -----

class WeekBubbleDaySerializer(serializers.Serializer):
    day = serializers.CharField()
    date = serializers.DateField(format="%Y-%m-%d")
    variant = serializers.ChoiceField(
        choices=["default", "today", "finished", "inProgress", "unfinished", "holiday"]
    )
    daily_clocked_hours = serializers.FloatField()


class WeekBubbleResponseSerializer(serializers.Serializer):
    week_day_data = WeekBubbleDaySerializer(many=True)
    total_clocked_hours = serializers.FloatField()
    employee_id = serializers.UUIDField()


# ----- GET /api/calendar/log-entries?date= (Catalog §3.3) -----

class LogEntryTaskSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()


class LogEntryItemSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    description = serializers.CharField()
    start_time = serializers.DateTimeField(format="iso-8601")
    end_time = serializers.DateTimeField(format="iso-8601")
    time_entry_id = serializers.UUIDField()
    overlap_message = serializers.CharField(allow_null=True)
    is_billable = serializers.BooleanField()
    task = LogEntryTaskSerializer()


class LogEntriesProjectSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    client_name = serializers.CharField()
    icon_color = serializers.CharField()
    background_color = serializers.CharField()
    is_billable = serializers.BooleanField()
    tasks = serializers.ListField(child=LogEntryTaskSerializer())
    total_minutes = serializers.IntegerField()
    total_hours = serializers.FloatField()
    log_entries = LogEntryItemSerializer(many=True)


class LogEntriesDaySerializer(serializers.Serializer):
    day = serializers.DateField(format="%Y-%m-%d")
    total_minutes = serializers.IntegerField()
    total_hours = serializers.FloatField()
    overlap_message = serializers.CharField(allow_null=True)
    projects = LogEntriesProjectSerializer(many=True)


class LogEntriesResponseSerializer(serializers.Serializer):
    week_total_hours = serializers.FloatField()
    days = LogEntriesDaySerializer(many=True)


# ----- Create/Update response (Catalog §4.1) — payload built in views -----
