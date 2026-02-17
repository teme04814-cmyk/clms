from django.contrib import admin
from .models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("id", "vin", "owner", "make", "model", "year")
    search_fields = ("vin", "owner__username", "make", "model")
