from django.db import models
from django.conf import settings
from django.utils import timezone


class Vehicle(models.Model):
    STATUS_CHOICES = (("active", "Active"), ("pending", "Pending"), ("inactive", "Inactive"))

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="vehicles")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    data = models.JSONField(default=dict, blank=True)
    registered_at = models.DateTimeField(default=timezone.now)

    # Legacy fields
    vin = models.CharField(max_length=128, blank=True, null=True)
    make = models.CharField(max_length=128, blank=True, null=True)
    model = models.CharField(max_length=128, blank=True, null=True)
    year = models.IntegerField(blank=True, null=True)

    def __str__(self):
        return f"Vehicle {self.id} - {getattr(self.owner, 'email', getattr(self.owner, 'username', 'owner'))}"
