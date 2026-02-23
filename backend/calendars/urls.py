"""
Calendar API URLs. Mounted at /api/calendar/ (config.urls).
Catalog: DefaultRouter for log-entries; path for projects.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import ProjectsView, LogEntriesViewSet

router = DefaultRouter()
router.register(r"log-entries", LogEntriesViewSet, basename="log-entries")

urlpatterns = [
    path("", include(router.urls)),
    path("projects", ProjectsView.as_view(), name="projects"),
]
