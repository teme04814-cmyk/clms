from rest_framework import serializers
from .models import License


class LicenseSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    license_photo_url = serializers.SerializerMethodField()
    license_photo_data_url = serializers.SerializerMethodField()

    class Meta:
        model = License
        fields = ("id", "owner", "license_type", "data", "status", "created_at", "license_photo", "license_photo_url", "license_photo_data_url")
        read_only_fields = ("id", "owner", "created_at", "license_photo")

    def get_license_photo_url(self, obj):
        request = self.context.get("request")
        if obj.license_photo and hasattr(obj.license_photo, "url"):
            if request:
                return request.build_absolute_uri(obj.license_photo.url)
            return obj.license_photo.url
        return None

    def get_license_photo_data_url(self, obj):
        try:
            f = getattr(obj, "license_photo", None)
            if not f or not hasattr(f, "path"):
                return None
            import base64, mimetypes
            mime = mimetypes.guess_type(f.name or "")[0] or "image/jpeg"
            with open(f.path, "rb") as fh:
                b64 = base64.b64encode(fh.read()).decode("ascii")
            return f"data:{mime};base64,{b64}"
        except Exception:
            return None
