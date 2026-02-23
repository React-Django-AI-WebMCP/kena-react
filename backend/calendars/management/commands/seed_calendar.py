"""
Seed sample projects and tasks so GET /api/calendar/projects returns data.
Run: python manage.py seed_calendar
Idempotent: creates only if no projects exist.
"""
from django.core.management.base import BaseCommand
from calendars.models import Project, Task


# Fixed UUIDs from API Mock Data Catalog so responses match mock shape
PROJECT_ID = "11111111-1111-1111-1111-111111111111"
TASK_IDS = [
    "22222222-2222-2222-2222-222222222222",
    "33333333-3333-3333-3333-333333333333",
]


class Command(BaseCommand):
    help = "Create sample projects and tasks for development (idempotent)."

    def handle(self, *args, **options):
        if Project.objects.exists():
            self.stdout.write("Projects already exist; skipping seed.")
            return
        project = Project.objects.create(
            id=PROJECT_ID,
            project_name="Internal Platform",
            project_color="#4F46E5",
            client_name="Aubergine Labs",
            is_billable=False,
            is_active=True,
        )
        Task.objects.create(
            id=TASK_IDS[0],
            project=project,
            task_name="Calendar integration",
            is_active=True,
            is_deleted=False,
        )
        Task.objects.create(
            id=TASK_IDS[1],
            project=project,
            task_name="Refactor time entry service",
            is_active=True,
            is_deleted=False,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Created project '{project.project_name}' with 2 tasks."
            )
        )
