from django.contrib import admin
from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "uploader", "uploaded_at", "application", "download_link")
    search_fields = ("name", "uploader__email")

    def download_link(self, obj):
        if not obj.file:
            return ""
        from django.utils.html import format_html
        return format_html('<a href="{}" download>Download</a>', obj.file.url)

    download_link.short_description = "Download"
