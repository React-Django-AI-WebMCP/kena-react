"""
URL configuration. API prefix: /api.
Calendar APIs: /api/calendar/ (see calendars.urls).
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/calendar/", include("calendars.urls")),
]
