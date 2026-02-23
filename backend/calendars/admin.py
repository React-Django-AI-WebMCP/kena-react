from django.contrib import admin
from .models import Project, Task, TimeEntry, Attendee


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ["project_name", "client_name", "is_billable", "is_active"]


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ["task_name", "project", "is_active", "is_deleted"]


@admin.register(TimeEntry)
class TimeEntryAdmin(admin.ModelAdmin):
    list_display = ["id", "project", "task", "start_time", "end_time", "is_billable"]


@admin.register(Attendee)
class AttendeeAdmin(admin.ModelAdmin):
    list_display = ["id", "name"]
