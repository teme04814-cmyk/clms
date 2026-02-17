from django.core.management.base import BaseCommand
from django.utils import timezone
from django.core.mail import send_mail
from partnerships.models import Partnership, PartnershipApprovalLog


class Command(BaseCommand):
    help = "Mark expired partnerships and notify stakeholders"

    def handle(self, *args, **options):
        today = timezone.localdate()
        qs = Partnership.objects.filter(end_date__lt=today).exclude(status="Expired")
        for p in qs:
            p.status = "Expired"
            p.save(update_fields=["status"])
            PartnershipApprovalLog.objects.create(partnership=p, action="Expired", notes="Auto-expiry cron")
            try:
                send_mail(
                    "Partnership Expired",
                    f"Partnership {p.id} has expired on {p.end_date}.",
                    None,
                    [getattr(p.main_contractor, "email", None), getattr(p.partner_company, "email", None)],
                    fail_silently=True,
                )
            except Exception:
                pass
        self.stdout.write(self.style.SUCCESS(f"Processed {qs.count()} expired partnerships"))
