from django.db import models
from django.conf import settings
from datetime import date


class License(models.Model):
    LICENSE_TYPES = (
        ("contractor", "Contractor"),
        ("professional", "Professional"),
        ("import_export", "Import/Export"),
        ("partnership", "Partnership"),
        ("vehicle", "Vehicle"),
    )
    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("active", "Active"),
        ("expired", "Expired"),
        ("revoked", "Revoked"),
    )

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="licenses")
    license_type = models.CharField(max_length=50, choices=LICENSE_TYPES)
    license_number = models.CharField(max_length=50, unique=True, null=True, blank=True)
    issued_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='issued_licenses')
    issued_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    data = models.JSONField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    license_photo = models.ImageField(upload_to='license_photos/%Y/%m/%d/', blank=True, null=True)
    qr_code_data = models.CharField(max_length=255, blank=True, null=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{getattr(self.owner, 'email', getattr(self.owner, 'username', 'owner'))} - {self.license_type} ({self.status})"

    @property
    def is_active(self):
        if self.status != 'active':
            return False
        if self.expiry_date and self.expiry_date < date.today():
            return False
        return True
