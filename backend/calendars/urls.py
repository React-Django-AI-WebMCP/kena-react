"""
Calendar API URLs. Mounted at /api/calendar/ (config.urls).
Catalog §3: log-entries (list + CRUD), projects, week-bubble.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import ProjectsView, WeekBubbleView, LogEntriesViewSet

router = DefaultRouter()
router.register(r"log-entries", LogEntriesViewSet, basename="log-entries")

urlpatterns = [
    path("", include(router.urls)),
    path("projects", ProjectsView.as_view(), name="projects"),
    path("week-bubble/", WeekBubbleView.as_view(), name="week-bubble"),
]
