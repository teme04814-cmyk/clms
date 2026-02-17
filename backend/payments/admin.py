from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("id", "payer", "license_number", "amount", "currency", "payment_method", "transaction_id", "status", "paid_at", "created_at")
    list_filter = ("status", "currency", "payment_method")
    search_fields = ("payer__username", "license_number", "transaction_id")
