from django.contrib import admin
from .models import License


@admin.register(License)
class LicenseAdmin(admin.ModelAdmin):
    list_display = ("id", "owner", "license_type", "status", "created_at")
    list_filter = ("license_type", "status")
    search_fields = ("owner__username", "data")
