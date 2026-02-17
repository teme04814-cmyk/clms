from rest_framework import serializers
from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    applicant = serializers.ReadOnlyField(source="applicant.email")

    class Meta:
        model = Application
        fields = ("id", "applicant", "license_type", "subtype", "data", "status", "created_at", "updated_at")
        read_only_fields = ("id", "applicant", "created_at", "updated_at")
