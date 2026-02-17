from django.db import models
from django.conf import settings
import os


def upload_to_user(instance, filename):
    """Store uploaded files under a path that includes the uploader's email to avoid mixing.

    Path: documents/{user_email}/{YYYY}/{MM}/{original_filename}
    """
    # sanitize email for filesystem
    email = "unknown"
    try:
        if instance and getattr(instance, "uploader", None):
            email = instance.uploader.email or "unknown"
    except Exception:
        email = "unknown"

    # replace characters that are problematic in paths
    safe_email = email.replace("@", "_at_").replace(".", "_")
    return os.path.join("documents", safe_email, "%Y", "%m", filename)


class Document(models.Model):
    uploader = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="documents")
    file = models.FileField(upload_to=upload_to_user)
    name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    application = models.ForeignKey(
        "applications.Application",
        on_delete=models.CASCADE,
        related_name="documents",
        blank=True,
        null=True,
    )

    def __str__(self):
        return self.name or self.file.name
