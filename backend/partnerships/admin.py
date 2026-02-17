from django.contrib import admin
from .models import Partnership


@admin.register(Partnership)
class PartnershipAdmin(admin.ModelAdmin):
    list_display = ("id", "main_contractor", "partner_company", "partnership_type", "status", "created_at")
    search_fields = ("main_contractor__name", "partner_company__name", "partnership_type", "status")
