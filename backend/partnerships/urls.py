from rest_framework.routers import DefaultRouter
from .views import PartnershipViewSet, PartnershipApplicationViewSet, create_partnership, partner_confirm, approve_partnership, verify_partnership, certificate_partnership, create_partnership_application
from django.urls import path, include

router = DefaultRouter()
router.register(r"", PartnershipViewSet, basename="partnership")
router.register(r"applications", PartnershipApplicationViewSet, basename="partnership-application")

urlpatterns = [
    path("", include(router.urls)),
    path("create/", create_partnership),
    path("applications/create/", create_partnership_application),
    path("<str:pk>/confirm/", partner_confirm),
    path("<str:pk>/approve/", approve_partnership),
    path("verify/<str:pk>/", verify_partnership),
    path("<str:pk>/certificate/", certificate_partnership),
]
