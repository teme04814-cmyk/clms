from rest_framework import viewsets, permissions
from .models import Payment
from .serializers import PaymentSerializer
from licenses.models import License
from django.utils import timezone
from applications.models import Application


class IsPayerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.payer == request.user


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsPayerOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Payment.objects.all()
        return Payment.objects.filter(payer=user)

    def perform_create(self, serializer):
        data = self.request.data or {}
        metadata = data.get("metadata") or {}
        lic_number = data.get("license_number") or metadata.get("license_number")
        method = data.get("payment_method") or metadata.get("gateway")
        txn = data.get("transaction_id") or metadata.get("transaction_id")
        status = data.get("status") or "pending"
        app_id = data.get("application_id") or metadata.get("application_id")
        lic_obj = None
        if lic_number:
            try:
                lic_obj = License.objects.filter(license_number=str(lic_number)).first()
            except Exception:
                lic_obj = None
        app_obj = None
        if app_id:
            try:
                app_obj = Application.objects.filter(pk=int(app_id)).first()
            except Exception:
                app_obj = None
        paid_at = None
        if status in ("completed", "paid"):
            paid_at = timezone.now()
        instance = serializer.save(
            payer=self.request.user,
            license=lic_obj,
            license_number=lic_number,
            application=app_obj,
            payment_method=method,
            transaction_id=txn,
            paid_at=paid_at,
        )
        if lic_obj and paid_at:
            try:
                lic_obj.status = "active"
                lic_obj.save(update_fields=["status"])
            except Exception:
                pass
