from rest_framework import serializers
from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    uploader = serializers.ReadOnlyField(source="uploader.email")

    class Meta:
        model = Document
        fields = ("id", "uploader", "file", "name", "uploaded_at", "application")
        read_only_fields = ("id", "uploader", "uploaded_at")
