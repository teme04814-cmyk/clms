from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.contrib.auth import get_user_model
from licenses.models import License


class StatisticsView(APIView):
    """Return simple aggregated statistics for the homepage."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, *args, **kwargs):
        try:
            total_licenses = License.objects.count()
            contractors = License.objects.filter(license_type='contractor').count()
            professionals = License.objects.filter(license_type='professional').count()
            # Consider 'approved' and 'active' as approved/digitally approved
            approved_count = License.objects.filter(status__in=('approved', 'active')).count()

            approval_percent = 0
            if total_licenses:
                approval_percent = round((approved_count / total_licenses) * 100)

            data = {
                'licensed_contractors': contractors,
                'professionals': professionals,
                'digital_approval_percent': approval_percent,
                'online_access': '24/7',
            }
            return Response(data)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
