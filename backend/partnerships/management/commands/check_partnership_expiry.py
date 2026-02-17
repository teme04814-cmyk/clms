from django.core.management.base import BaseCommand
from partnerships.models import Partnership, PartnershipApprovalLog
from django.utils import timezone


class Command(BaseCommand):
    def handle(self, *args, **kwargs):
        today = timezone.localdate()
        expired = Partnership.objects.filter(end_date__lt=today, status__in=["Approved", "Active"])
        count_expired = 0
        count_suspended = 0
        for p in expired:
            p.status = "Expired"
            p.save(update_fields=["status"])
            PartnershipApprovalLog.objects.create(partnership=p, action="Expired")
            # Auto-suspend immediately after expiry to prevent activity
            p.status = "Suspended"
            p.save(update_fields=["status"])
            PartnershipApprovalLog.objects.create(partnership=p, action="Suspended", notes="Auto-suspended by expiry job")
            count_expired += 1
            count_suspended += 1
        self.stdout.write(self.style.SUCCESS(f"Marked expired: {count_expired}, auto-suspended: {count_suspended}"))
