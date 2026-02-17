from django.db import models
from django.conf import settings


class Application(models.Model):
    LICENSE_TYPE_CHOICES = (
        ("contractor", "Contractor"),
        ("professional", "Professional"),
        ("import_export", "Import/Export"),
        ("partnership", "Partnership"),
    )

    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("info_requested", "Info Requested"),
        ("resubmitted", "Resubmitted"),
    )

    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="applications")
    license_type = models.CharField(max_length=50, choices=LICENSE_TYPE_CHOICES)
    data = models.JSONField(blank=True, null=True)
    # Optional subtype for more specific license categorization (e.g., grade-a, specialized)
    subtype = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def approve(self):
        self.status = "approved"
        self.save()

    def reject(self):
        self.status = "rejected"
        self.save()

    def request_info(self):
        self.status = "info_requested"
        self.save()

    def __str__(self):
        return f"{self.applicant} - {self.license_type} ({self.status})"


class ApplicationAction(models.Model):
    ACTION_CHOICES = (
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("info_requested", "Info Requested"),
        ("viewed", "Viewed"),
        ("uploaded", "Uploaded"),
    )

    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="actions")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=32, choices=ACTION_CHOICES)
    note = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-timestamp",)

    def __str__(self):
        who = self.actor.email if self.actor else "system"
        return f"{self.application} - {self.action} by {who} at {self.timestamp}"
