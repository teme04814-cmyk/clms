from rest_framework import serializers
from .models import Partnership, PartnershipApplication, PartnershipDocument, PartnershipApprovalLog
from companies.models import Company


class PartnershipSerializer(serializers.ModelSerializer):
    main_contractor_name = serializers.ReadOnlyField(source="main_contractor.name")
    partner_company_name = serializers.ReadOnlyField(source="partner_company.name")

    class Meta:
        model = Partnership
        fields = (
            "id",
            "main_contractor",
            "partner_company",
            "main_contractor_name",
            "partner_company_name",
            "partnership_type",
            "ownership_ratio_main",
            "ownership_ratio_partner",
            "start_date",
            "end_date",
            "certificate_number",
            "status",
            "qr_image",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "certificate_number", "qr_image", "created_at", "updated_at")


class PartnershipApplicationSerializer(serializers.ModelSerializer):
    applicant = serializers.ReadOnlyField(source="applicant.email")

    class Meta:
        model = PartnershipApplication
        fields = ("id", "applicant", "name", "description", "partners", "status", "created_at", "updated_at")
        read_only_fields = ("id", "applicant", "status", "created_at", "updated_at")


class PartnershipDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartnershipDocument
        fields = ("id", "partnership", "document_type", "file_path", "uploaded_at")
        read_only_fields = ("id", "uploaded_at")


class PartnershipApprovalLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.ReadOnlyField(source="actor.email")
    class Meta:
        model = PartnershipApprovalLog
        fields = ("id", "partnership", "action", "actor", "actor_email", "timestamp", "notes")
        read_only_fields = ("id", "timestamp")
