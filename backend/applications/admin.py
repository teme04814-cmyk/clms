from django.contrib import admin
from .models import Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("id", "applicant", "license_type", "status", "created_at")
    list_filter = ("license_type", "status", "created_at")
    search_fields = ("applicant__email",)
    readonly_fields = ("created_at", "updated_at")
    actions = ("approve_applications", "reject_applications", "download_documents_zip")

    def approve_applications(self, request, queryset):
        from django.utils import timezone
        from .models import ApplicationAction

        for app in queryset:
            app.status = "approved"
            app.updated_at = timezone.now()
            app.save()
            ApplicationAction.objects.create(application=app, actor=request.user, action="approved", note="Approved via admin action")

        self.message_user(request, f"Approved {queryset.count()} application(s)")

    approve_applications.short_description = "Approve selected applications"

    def reject_applications(self, request, queryset):
        from django.utils import timezone
        from .models import ApplicationAction

        for app in queryset:
            app.status = "rejected"
            app.updated_at = timezone.now()
            app.save()
            ApplicationAction.objects.create(application=app, actor=request.user, action="rejected", note="Rejected via admin action")

        self.message_user(request, f"Rejected {queryset.count()} application(s)")

    reject_applications.short_description = "Reject selected applications"

    def download_documents_zip(self, request, queryset):
        """Create a ZIP file containing all documents for the selected applications grouped by applicant."""
        import io
        import zipfile
        from django.http import HttpResponse

        zip_buffer = io.BytesIO()
        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
            for app in queryset:
                applicant_email = app.applicant.email.replace("@", "_at_").replace(".", "_")
                docs = app.documents.all()
                for doc in docs:
                    if not doc.file:
                        continue
                    try:
                        filename = f"{applicant_email}/{doc.name or doc.file.name.split('/')[-1]}"
                        file_path = doc.file.path
                        zf.write(file_path, arcname=filename)
                    except Exception:
                        # skip files we can't read
                        continue

        zip_buffer.seek(0)
        response = HttpResponse(zip_buffer.read(), content_type="application/zip")
        response["Content-Disposition"] = "attachment; filename=applications_documents.zip"
        return response

    download_documents_zip.short_description = "Download documents for selected applications (zip)"
