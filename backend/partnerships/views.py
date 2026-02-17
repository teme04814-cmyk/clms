from rest_framework import viewsets, permissions, decorators, response, status
from rest_framework.decorators import api_view, permission_classes
from django.utils import timezone
from django.db.models import Q
from django.db.models.functions import Cast
from django.db.models import CharField
from django.core.files.base import ContentFile
from django.core.files import File
import io, json
import qrcode
from .models import Partnership, PartnershipApplication, PartnershipApprovalLog, PartnershipDocument
from .serializers import PartnershipSerializer, PartnershipApplicationSerializer, PartnershipApprovalLogSerializer, PartnershipDocumentSerializer
from companies.models import Company


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.main_contractor == request.user


class PartnershipViewSet(viewsets.ModelViewSet):
    """
    Partnerships API
    """
    queryset = Partnership.objects.all()
    serializer_class = PartnershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Partnership.objects.all()
    
    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        ser = PartnershipSerializer(qs, many=True, context={"request": request})
        return response.Response(ser.data)

    def perform_create(self, serializer):
        partnership = serializer.save(status="Awaiting Partner Approval")
        PartnershipApprovalLog.objects.create(partnership=partnership, action="Created", actor=self.request.user)
        try:
            docs = self.request.data.get("documents") or {}
            from documents.models import Document
            for key, doc_id in (docs.items() if isinstance(docs, dict) else []):
                try:
                    d = Document.objects.filter(id=doc_id).first()
                    if d and d.file:
                        PartnershipDocument.objects.create(
                            partnership=partnership,
                            document_type=str(key),
                            file_path=d.file.name,
                        )
                except Exception:
                    continue
        except Exception:
            pass

    @decorators.action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        """
        Partner accepts/rejects partnership
        """
        partnership = self.get_object()
        action = request.data.get("action")
        if request.user != partnership.partner_company:
            return response.Response({"detail": "Only the partner can confirm."}, status=status.HTTP_403_FORBIDDEN)
        if action == "accept":
            partnership.status = "Pending"
            partnership.save()
            PartnershipApprovalLog.objects.create(partnership=partnership, action="PartnerAccepted", actor=request.user)
        else:
            partnership.status = "Rejected"
            partnership.save()
            PartnershipApprovalLog.objects.create(partnership=partnership, action="PartnerRejected", actor=request.user)
        return response.Response(PartnershipSerializer(partnership, context={"request": request}).data)

    @decorators.action(detail=False, methods=["get"], url_path="pending")
    def pending(self, request):
        """
        Government dashboard pending list
        """
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        qs = Partnership.objects.filter(status__in=["Pending", "Awaiting Partner Approval"])
        return response.Response(PartnershipSerializer(qs, many=True, context={"request": request}).data)

    def _validate_rules(self, partnership: Partnership):
        """
        Rule validation:
        - foreign ownership limit check (partner <= 49 for Foreign-Local)
        - both users must have at least one active license
        - duplicate prevention for active/approved of same pair/type
        """
        if partnership.partnership_type in ("Foreign-Local", "JV") and float(partnership.ownership_ratio_partner) > 49.0:
            return False, "Foreign ownership exceeds limit (max 49%)"
        # company license expiry and status checks
        if partnership.main_contractor.license_expiry_date and partnership.main_contractor.license_expiry_date < timezone.localdate():
            return False, "Main contractor license expired"
        if partnership.partner_company.license_expiry_date and partnership.partner_company.license_expiry_date < timezone.localdate():
            return False, "Partner company license expired"
        if partnership.partner_company.status and partnership.partner_company.status.lower() == "suspended":
            return False, "Partner is blacklisted"
        # duplicate prevention
        dup = Partnership.objects.filter(
            main_contractor=partnership.main_contractor,
            partner_company=partnership.partner_company,
            partnership_type=partnership.partnership_type,
            status__in=["Approved", "Active"]
        ).exclude(id=partnership.id).exists()
        if dup:
            return False, "Duplicate active partnership exists"
        return True, "OK"

    def _generate_qr(self, partnership: Partnership):
        payload = {
            "partnership_id": str(partnership.id),
            "companies": [partnership.main_contractor.name, partnership.partner_company.name],
            "valid_until": partnership.end_date.isoformat() if partnership.end_date else "",
        }
        img = qrcode.make(json.dumps(payload))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        partnership.qr_image.save(f"{partnership.id}.png", ContentFile(buf.read()), save=True)

    def _generate_certificate_number(self, partnership: Partnership):
        type_map = {
            "Joint Venture": "JV",
            "Subcontract": "SUB",
            "Foreign-Local": "FL",
            "Consortium": "CONS",
        }
        code = type_map.get(str(partnership.partnership_type), "PART")
        year = timezone.localdate().year
        base = f"CLMS-{code}-{year}"
        seq = Partnership.objects.filter(certificate_number__startswith=base).count() + 1
        partnership.certificate_number = f"{base}-{str(seq).zfill(4)}"
        partnership.save(update_fields=["certificate_number"])

    @decorators.action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        """
        Government approval
        """
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        partnership = self.get_object()
        valid, msg = self._validate_rules(partnership)
        if not valid:
            return response.Response({"detail": msg}, status=status.HTTP_400_BAD_REQUEST)
        partnership.status = "Approved"
        partnership.save()
        if not partnership.certificate_number:
            self._generate_certificate_number(partnership)
        PartnershipApprovalLog.objects.create(partnership=partnership, action="Approved", actor=request.user)
        self._generate_qr(partnership)
        return response.Response(PartnershipSerializer(partnership, context={"request": request}).data)

    @decorators.action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        partnership = self.get_object()
        partnership.status = "Rejected"
        partnership.save()
        PartnershipApprovalLog.objects.create(partnership=partnership, action="Rejected", actor=request.user)
        return response.Response(PartnershipSerializer(partnership, context={"request": request}).data)

    @decorators.action(detail=True, methods=["get"], url_path="public")
    def public(self, request, pk=None):
        """
        Public verification of a single partnership
        """
        partnership = self.get_object()
        return response.Response(PartnershipSerializer(partnership, context={"request": request}).data)

    @decorators.action(detail=False, methods=["get"], url_path="active")
    def active(self, request):
        qs = Partnership.objects.filter(status__in=["Approved", "Active"]).exclude(end_date__lt=timezone.localdate())
        return response.Response(PartnershipSerializer(qs, many=True, context={"request": request}).data)

    @decorators.action(detail=True, methods=["get"], url_path="documents")
    def documents(self, request, pk=None):
        p = self.get_object()
        docs = PartnershipDocument.objects.filter(partnership=p).order_by("-uploaded_at")
        return response.Response(PartnershipDocumentSerializer(docs, many=True).data)
    
    @decorators.action(detail=True, methods=["post"], url_path="request_correction")
    def request_correction(self, request, pk=None):
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        p = self.get_object()
        note = str(request.data.get("note") or "Correction requested by officer")
        p.status = "Correction Requested"
        p.save(update_fields=["status"])
        PartnershipApprovalLog.objects.create(partnership=p, action="Rejected", actor=request.user, notes=note)
        return response.Response({"status": p.status, "note": note})
def generate_qr(p: Partnership):
    data = {
        "id": str(p.id),
        "main": p.main_contractor.name,
        "partner": p.partner_company.name,
        "valid_until": str(p.end_date) if p.end_date else "",
    }
    img = qrcode.make(json.dumps(data))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    p.qr_image.save(f"qr_{p.id}.png", ContentFile(buf.read()), save=True)

@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def create_partnership(request):
    serializer = PartnershipSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(status="Awaiting Partner Approval")
        return response.Response(serializer.data)
    return response.Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def create_partnership_application(request):
    data = request.data if isinstance(request.data, dict) else {}
    try:
        payload = {
            "name": data.get("name") or data.get("partnershipName") or f"Partnership Application",
            "description": data.get("description"),
            "partners": data.get("partners"),
        }
    except Exception:
        payload = data
    serializer = PartnershipApplicationSerializer(data=payload)
    if serializer.is_valid():
        obj = serializer.save(applicant=request.user)
        return response.Response(PartnershipApplicationSerializer(obj).data, status=status.HTTP_201_CREATED)
    return response.Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def partner_confirm(request, pk: str):
    p = Partnership.objects.get(id=pk)
    action = request.data.get("action")
    if action == "accept":
        p.status = "Pending"
    else:
        p.status = "Rejected"
    p.save()
    return response.Response({"status": p.status})

@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def approve_partnership(request, pk: str):
    p = Partnership.objects.get(id=pk)
    # reuse internal validation
    view = PartnershipViewSet()
    valid, msg = view._validate_rules(p)
    if not valid:
        return response.Response({"error": msg}, status=status.HTTP_400_BAD_REQUEST)
    p.status = "Approved"
    p.save()
    generate_qr(p)
    return response.Response({"status": "Approved"})

@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def verify_partnership(request, pk: str):
    p = Partnership.objects.get(id=pk)
    return response.Response({
        "main_company": p.main_contractor.name,
        "partner_company": p.partner_company.name,
        "ownership_partner": float(p.ownership_ratio_partner),
        "valid_until": str(p.end_date) if p.end_date else "",
        "status": p.status,
    })

@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def certificate_partnership(request, pk: str):
    p = Partnership.objects.get(id=pk)
    approved_log = PartnershipApprovalLog.objects.filter(partnership=p, action="Approved").order_by("-timestamp").first()
    approved_by = None
    if approved_log and approved_log.actor:
        approved_by = getattr(approved_log.actor, "get_full_name", None)
        if callable(approved_by):
            approved_by = approved_log.actor.get_full_name() or approved_log.actor.username
        else:
            approved_by = getattr(approved_log.actor, "username", getattr(approved_log.actor, "email", None))
    data = {
        "partnership_id": str(p.id),
        "partnership_type": p.partnership_type,
        "certificate_number": p.certificate_number or "",
        "ownership_ratio_main": float(p.ownership_ratio_main),
        "ownership_ratio_partner": float(p.ownership_ratio_partner),
        "start_date": str(p.start_date) if p.start_date else "",
        "end_date": str(p.end_date) if p.end_date else "",
        "status": p.status,
        "main_contractor": {
            "name": p.main_contractor.name,
            "license_number": p.main_contractor.license_number,
        },
        "partner_company": {
            "name": p.partner_company.name,
            "license_number": p.partner_company.license_number,
        },
        "qr_image": p.qr_image.url if p.qr_image else "",
        "approved_by": approved_by or "",
    }
    return response.Response(data)

class IsApplicantOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.applicant == request.user


class PartnershipApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = PartnershipApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsApplicantOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return PartnershipApplication.objects.all()
        return PartnershipApplication.objects.filter(applicant=user)

    def perform_create(self, serializer):
        serializer.save(applicant=self.request.user)

    @decorators.action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        app = self.get_object()
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        p = Partnership.objects.create(
            main_contractor=app.applicant,
            partner_company=app.applicant,  # placeholder; real partner should come from app.partners
            partnership_type=(app.partners or [{}])[0].get("type", "Joint Venture"),
            ownership_ratio_main=60,
            ownership_ratio_partner=40,
            status="Pending",
        )
        PartnershipApprovalLog.objects.create(partnership=p, action="Created", actor=request.user, notes="Created from application")
        app.approve()
        return response.Response(self.get_serializer(app).data)

    @decorators.action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        app = self.get_object()
        if not request.user.is_staff and not request.user.is_superuser:
            return response.Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        app.reject()
        return response.Response(self.get_serializer(app).data)
