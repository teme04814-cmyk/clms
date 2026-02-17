from rest_framework import viewsets, permissions, decorators, response, status
from datetime import date
from django.core.files.base import ContentFile
import base64
from .models import Application
from .serializers import ApplicationSerializer
from licenses.models import License
from partnerships.models import Partnership
from documents.models import Document


class IsApplicantOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if getattr(request.user, "is_staff", False) or getattr(request.user, "is_superuser", False):
            return True
        return obj.applicant == request.user


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsApplicantOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Application.objects.all()
        return Application.objects.filter(applicant=user)

    def perform_create(self, serializer):
        # Normalize subtype: accept top-level `subtype` or `data.subtype` and persist to model.field
        data = serializer.validated_data.get('data') if hasattr(serializer, 'validated_data') else None
        subtype = None
        # check request data first
        if isinstance(self.request.data, dict):
            subtype = self.request.data.get('subtype') or self.request.data.get('data', {}).get('subtype')

        # fallback to serializer validated data
        if not subtype and data:
            subtype = data.get('subtype')

        if subtype:
            serializer.save(applicant=self.request.user, subtype=subtype)
        else:
            serializer.save(applicant=self.request.user)

    @decorators.action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        app = self.get_object()
        # Only staff/admin users may approve applications
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        # If partnership application, create Partnership record instead of License
        if app.license_type == "partnership":
            data = app.data or {}
            name = data.get("partnershipName") or data.get("name") or f"Partnership #{app.id}"
            description = data.get("description") or data.get("projectScope") or ""
            partners = data.get("partners") or []
            Partnership.objects.create(
                owner=app.applicant,
                name=name,
                description=description,
                partners=partners,
            )
            app.approve()
            return response.Response(self.get_serializer(app).data)

        # Create License for applicant based on application data (default path)
        license_data = app.data or {}

        # Generate a unique, human‑readable license number compatible with verification
        today = date.today()
        year = today.year
        prefix = "LIC"
        seq = License.objects.count() + 1
        while True:
            candidate = f"{prefix}-{year:04d}-{seq:06d}"
            if not License.objects.filter(license_number=candidate).exists():
                license_number = candidate
                break
            seq += 1

        # Default validity: 5 years from today
        expiry = date(today.year + 5, today.month, today.day)

        # Merge application data with standardized license metadata
        base_data = license_data if isinstance(license_data, dict) else {}
        merged_data = {
            **base_data,
            "subtype": app.subtype,
            "licenseNumber": license_number,
            "issueDate": today.isoformat(),
            "expiryDate": expiry.isoformat(),
        }

        # Persist a fully-formed, verifiable License
        lic = License.objects.create(
            owner=app.applicant,
            license_type=app.license_type,
            license_number=license_number,
            issued_by=request.user,
            issued_date=today,
            expiry_date=expiry,
            data=merged_data,
            status="active",
        )

        # Attach applicant-uploaded photo to the license certificate
        # Mapping by license type:
        # - contractor: prefer 'applicantPhoto' or 'profilePhoto'
        # - professional: prefer 'professionalPhoto' then 'applicantPhoto'
        # - import_export: prefer 'companyRepresentativePhoto' then 'companyPhoto' then 'applicantPhoto'
        if not lic.license_photo:
            try:
                docs = base_data.get('documents') if isinstance(base_data, dict) else None
                preferred_keys = []
                if app.license_type == "contractor":
                    preferred_keys = ["profilePhoto", "companyPhoto", "applicantPhoto"]
                elif app.license_type == "professional":
                    preferred_keys = ["professionalPhoto", "applicantPhoto", "profilePhoto"]
                elif app.license_type == "import_export":
                    preferred_keys = ["companyRepresentativePhoto", "companyPhoto", "applicantPhoto"]
                else:
                    preferred_keys = ["profilePhoto", "professionalPhoto", "companyRepresentativePhoto", "companyPhoto", "applicantPhoto"]

                photo_id = None
                if isinstance(docs, dict):
                    for key in preferred_keys:
                        val = docs.get(key)
                        if val:
                            # Accept integer ID, numeric string ID, or nested object with 'id'
                            try:
                                if isinstance(val, int):
                                    photo_id = val
                                    break
                                if isinstance(val, str) and str(val).strip().isdigit():
                                    photo_id = int(str(val).strip())
                                    break
                                if isinstance(val, dict):
                                    inner_id = val.get('id') or val.get('pk')
                                    if inner_id and str(inner_id).strip().isdigit():
                                        photo_id = int(str(inner_id).strip())
                                        break
                                    # Some UIs store separate *_id fields alongside the object
                                    id_field = docs.get(f"{key}_id")
                                    if id_field and str(id_field).strip().isdigit():
                                        photo_id = int(str(id_field).strip())
                                        break
                            except Exception:
                                pass

                if photo_id:
                    try:
                        doc = Document.objects.get(id=photo_id)
                        if doc.file:
                            file_name = doc.file.name.split('/')[-1]
                            try:
                                doc.file.open("rb")
                                from django.core.files.base import ContentFile
                                lic.license_photo.save(file_name, ContentFile(doc.file.read()), save=True)
                            finally:
                                try:
                                    doc.file.close()
                                except Exception:
                                    pass
                            try:
                                doc.application = app
                                doc.save()
                            except Exception:
                                pass
                            try:
                                d = lic.data if isinstance(lic.data, dict) else {}
                                d.update({"licensePhotoDocumentId": doc.id})
                                lic.data = d
                                lic.save(update_fields=["data"])
                            except Exception:
                                pass
                    except Document.DoesNotExist:
                        pass
                # If we did not get a numeric ID, try resolving by stored URL or name
                if not lic.license_photo and isinstance(docs, dict):
                    try:
                        for key in preferred_keys:
                            name = docs.get(f"{key}_name")
                            url = docs.get(f"{key}_url")
                            if not name and not url:
                                continue
                            # Find latest document by uploader and optional name match
                            qs = Document.objects.filter(uploader=app.applicant).order_by("-uploaded_at")
                            if name:
                                qs = qs.filter(name=name)
                            candidate = qs.first()
                            if candidate and candidate.file:
                                file_name = candidate.file.name.split('/')[-1]
                                try:
                                    candidate.file.open("rb")
                                    from django.core.files.base import ContentFile
                                    lic.license_photo.save(file_name, ContentFile(candidate.file.read()), save=True)
                                finally:
                                    try:
                                        candidate.file.close()
                                    except Exception:
                                        pass
                                try:
                                    candidate.application = app
                                    candidate.save()
                                except Exception:
                                    pass
                                try:
                                    d = lic.data if isinstance(lic.data, dict) else {}
                                    d.update({"licensePhotoDocumentId": candidate.id})
                                    lic.data = d
                                    lic.save(update_fields=["data"])
                                except Exception:
                                    pass
                                break
                    except Exception:
                        pass
            except Exception:
                pass

            # Fallback: use the most recent image document linked to the application
            if not lic.license_photo:
                try:
                    qs = Document.objects.filter(application=app).order_by("-uploaded_at")
                    for doc in qs:
                        try:
                            name_lower = (doc.file.name or "").lower()
                            if name_lower.endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp')):
                                file_name = doc.file.name.split('/')[-1]
                                try:
                                    doc.file.open("rb")
                                    from django.core.files.base import ContentFile
                                    lic.license_photo.save(file_name, ContentFile(doc.file.read()), save=True)
                                finally:
                                    try:
                                        doc.file.close()
                                    except Exception:
                                        pass
                                try:
                                    d = lic.data if isinstance(lic.data, dict) else {}
                                    d.update({"licensePhotoDocumentId": doc.id})
                                    lic.data = d
                                    lic.save(update_fields=["data"])
                                except Exception:
                                    pass
                                break
                        except Exception:
                            continue
                except Exception:
                    pass

            # Final fallback: any recent image document uploaded by the applicant
            if not lic.license_photo:
                try:
                    qs = Document.objects.filter(uploader=app.applicant).order_by("-uploaded_at")
                    for doc in qs:
                        try:
                            name_lower = (doc.file.name or "").lower()
                            if name_lower.endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp')):
                                file_name = doc.file.name.split('/')[-1]
                                try:
                                    doc.file.open("rb")
                                    from django.core.files.base import ContentFile
                                    lic.license_photo.save(file_name, ContentFile(doc.file.read()), save=True)
                                finally:
                                    try:
                                        doc.file.close()
                                    except Exception:
                                        pass
                                try:
                                    d = lic.data if isinstance(lic.data, dict) else {}
                                    d.update({"licensePhotoDocumentId": doc.id})
                                    lic.data = d
                                    lic.save(update_fields=["data"])
                                except Exception:
                                    pass
                                break
                        except Exception:
                            continue
                except Exception:
                    pass

        app.approve()
        return response.Response(self.get_serializer(app).data)

    @decorators.action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        app = self.get_object()
        app.reject()
        return response.Response(self.get_serializer(app).data)

    @decorators.action(detail=True, methods=["post"], url_path="request_info")
    def request_info(self, request, pk=None):
        app = self.get_object()
        app.request_info()
        return response.Response(self.get_serializer(app).data)
