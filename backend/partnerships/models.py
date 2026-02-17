from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid
from companies.models import Company


class Partnership(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    main_contractor = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="main_partnerships", null=True, blank=True)
    partner_company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="partner_partnerships", null=True, blank=True)
    partnership_type = models.CharField(max_length=50, choices=(
        ("Joint Venture", "Joint Venture"),
        ("Subcontract", "Subcontract"),
        ("Foreign-Local", "Foreign-Local"),
        ("Consortium", "Consortium"),
    ), default="Joint Venture")
    ownership_ratio_main = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    ownership_ratio_partner = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    certificate_number = models.CharField(max_length=100, blank=True, null=True, unique=True)
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Awaiting Partner Approval", "Awaiting Partner Approval"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
        ("Active", "Active"),
        ("Suspended", "Suspended"),
        ("Expired", "Expired"),
        ("Correction Requested", "Correction Requested"),
    )
    status = models.CharField(max_length=40, choices=STATUS_CHOICES, default="Pending")
    qr_image = models.ImageField(upload_to="partnership_qr/%Y/%m/", blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.id} - {self.main_contractor} + {self.partner_company}"

    @property
    def is_expired(self):
        return bool(self.end_date and self.end_date < timezone.localdate())


class PartnershipDocument(models.Model):
    partnership = models.ForeignKey(Partnership, on_delete=models.CASCADE, related_name="documents")
    document_type = models.CharField(max_length=50)
    file_path = models.FileField(upload_to="partnership_documents/%Y/%m/")
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.document_type} for {self.partnership_id}"


class PartnershipApprovalLog(models.Model):
    ACTION_CHOICES = (
        ("Created", "Created"),
        ("PartnerAccepted", "PartnerAccepted"),
        ("PartnerRejected", "PartnerRejected"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
        ("Suspended", "Suspended"),
        ("Expired", "Expired"),
    )
    partnership = models.ForeignKey(Partnership, on_delete=models.CASCADE, related_name="audit_logs")
    action = models.CharField(max_length=50, choices=ACTION_CHOICES)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.partnership_id} - {self.action} - {self.timestamp}"


class PartnershipApplication(models.Model):
    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("info_requested", "Info Requested"),
        ("resubmitted", "Resubmitted"),
    )
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="partnership_applications")
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    partners = models.JSONField(blank=True, null=True)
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
        return f"{self.name} ({getattr(self.applicant, 'email', getattr(self.applicant, 'username', 'applicant'))})"
