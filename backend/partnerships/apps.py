from django.apps import AppConfig
from django.utils import timezone
from django.db.models.signals import post_save, pre_save
from django.core.mail import send_mail


class PartnershipsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "partnerships"

    def ready(self):
        from .models import Partnership

        def set_expired_status(sender, instance: Partnership, **kwargs):
            if instance.end_date and instance.end_date < timezone.localdate():
                instance.status = "Expired"

        def notify_on_save(sender, instance: Partnership, created, **kwargs):
            if instance.status == "Expired":
                try:
                    send_mail(
                        "Partnership Expired",
                        f"Partnership {instance.id} has expired on {instance.end_date}.",
                        None,
                        [getattr(instance.main_contractor, "email", None), getattr(instance.partner_company, "email", None)],
                        fail_silently=True,
                    )
                except Exception:
                    pass

        pre_save.connect(set_expired_status, sender=Partnership, dispatch_uid="partnership_set_expired")
        post_save.connect(notify_on_save, sender=Partnership, dispatch_uid="partnership_notify_expired")
