"""
Models for calendar APIs. Shapes follow API Mock Data Catalog.

Calendar view story: no schema changes; GET log-entries and week-bubble use existing models.
Delete time entry story: no schema changes; DELETE uses TimeEntry id only (Catalog §4.3).
List view story: no schema changes; uses existing log-entries and projects (Catalog §3.2, §3.3).
Drag-and-drop story: no schema changes; move/resize use PUT update (Catalog §4.2).
"""
import uuid
from django.db import models


class Project(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_name = models.CharField(max_length=255)
    project_color = models.CharField(max_length=7, default="#4F46E5")
    client_name = models.CharField(max_length=255, blank=True)
    is_billable = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["project_name"]


class Task(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="tasks")
    task_name = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["task_name"]


class TimeEntry(models.Model):
    """Log entry / time entry. Catalog §4.1, §4.2."""
    ENTRY_TYPE_MANUAL = "manual"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="time_entries")
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="time_entries")
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    description = models.TextField(blank=True)
    is_billable = models.BooleanField(default=False)
    entry_type = models.CharField(max_length=32, default=ENTRY_TYPE_MANUAL)
    # mentioned_employees stored as M2M; attendees derived for response
    mentioned_employees = models.ManyToManyField(
        "calendars.Attendee",
        related_name="time_entries",
        blank=True,
    )

    class Meta:
        ordering = ["-start_time"]

    @property
    def duration_minutes(self):
        if self.end_time and self.start_time:
            delta = self.end_time - self.start_time
            return int(delta.total_seconds() / 60)
        return 0


class Attendee(models.Model):
    """Placeholder for mentioned_employees / attendees. No auth user link in scaffold."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
