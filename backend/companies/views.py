from rest_framework import viewsets, permissions
from rest_framework.response import Response
from rest_framework.decorators import action
from django.db.models import Q
from .models import Company
from .serializers import CompanySerializer


class CompanyViewSet(viewsets.ModelViewSet):
    queryset = Company.objects.all().order_by("name")
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=["get"])
    def search(self, request):
        q = request.query_params.get("q", "").strip()
        if not q:
            return Response([])
        qs = Company.objects.filter(
            Q(name__icontains=q) | Q(registration_number__icontains=q) | Q(license_number__icontains=q)
        ).order_by("name")[:20]
        return Response(CompanySerializer(qs, many=True).data)
