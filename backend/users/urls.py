from django.urls import path
from .views import RegisterView, MeView, LogoutView, PasswordResetView, PasswordResetConfirmView, ActivationResendView, ActivationConfirmView, CustomTokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.views import TokenObtainPairView as BaseTokenObtainPairView
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.settings import api_settings as jwt_api_settings
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class TokenView(BaseTokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

urlpatterns = [
    path("", RegisterView.as_view(), name="register_root"),
    path("register/", RegisterView.as_view(), name="register"),
    path("me/", MeView.as_view(), name="me"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("password-reset/", PasswordResetView.as_view(), name="password_reset"),
    path("password-reset-confirm/", PasswordResetConfirmView.as_view(), name="password_reset_confirm"),
    path("token/", TokenView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("activate/", ActivationResendView.as_view(), name="activation_resend"),
    path("activate/confirm/", ActivationConfirmView.as_view(), name="activation_confirm"),
]
