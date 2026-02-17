from django.core.management.base import BaseCommand
from django.utils import timezone

class Command(BaseCommand):
    help = 'Fix License.license_type for Licenses created from Applications (match application.license_type)'

    def handle(self, *args, **options):
        try:
            from applications.models import Application
            from licenses.models import License
        except Exception as e:
            self.stderr.write(f'Failed to import models: {e}')
            return

        updated = 0
        checked = 0
        now = timezone.now()

        apps = Application.objects.filter(status='approved')
        for app in apps:
            checked += 1
            data = app.data or {}
            license_num = data.get('licenseNumber') or data.get('registrationNumber')
            lic = None
            if license_num:
                lic = License.objects.filter(license_number=str(license_num)).first()

            if not lic:
                # try to find a recent license for the same owner near approval time
                window = timezone.timedelta(minutes=10)
                start = (app.updated_at or app.created_at or now) - window
                end = (app.updated_at or app.created_at or now) + window
                lic = License.objects.filter(owner=app.applicant, created_at__range=(start, end)).order_by('-created_at').first()

            if not lic:
                self.stdout.write(f'No license found for Application {app.id} (applicant={app.applicant})')
                continue

            desired = app.license_type
            if lic.license_type != desired:
                old = lic.license_type
                lic.license_type = desired
                lic.save(update_fields=['license_type'])
                updated += 1
                self.stdout.write(f'Updated License {lic.id}: {old} -> {desired}')

        self.stdout.write(self.style.SUCCESS(f'Checked {checked} applications, updated {updated} licenses.'))
