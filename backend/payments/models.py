from django.db import models
from django.conf import settings
from licenses.models import License
from applications.models import Application


class Payment(models.Model):
    STATUS_CHOICES = (("pending", "Pending"), ("completed", "Completed"), ("failed", "Failed"), ("paid", "Paid"))

    payer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="USD")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    metadata = models.JSONField(blank=True, null=True)
    license = models.ForeignKey(License, on_delete=models.SET_NULL, null=True, blank=True, related_name="payments")
    license_number = models.CharField(max_length=50, null=True, blank=True)
    application = models.ForeignKey(Application, on_delete=models.SET_NULL, null=True, blank=True, related_name="payments")
    payment_method = models.CharField(max_length=50, null=True, blank=True)
    transaction_id = models.CharField(max_length=100, null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        lic = self.license_number or (self.license.license_number if self.license else "")
        return f"{getattr(self.payer, 'email', getattr(self.payer, 'username', 'payer'))} - {lic} - {self.amount} {self.currency} ({self.status})"
