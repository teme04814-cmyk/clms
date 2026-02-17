from rest_framework import generics, permissions
from django.contrib.auth import get_user_model
from .serializers import UserSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils.http import urlsafe_base64_decode
from django.utils.encoding import force_str
from django.contrib.auth.tokens import default_token_generator
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.forms import PasswordResetForm
from django.conf import settings
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.core.mail import send_mail
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import AuthenticationFailed


User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = UserSerializer

    def perform_create(self, serializer):
        user = serializer.save()
        try:
            uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            # Backend activation endpoint; you can adjust to frontend route if desired
            base_url = settings.ALLOWED_HOSTS[0] if settings.ALLOWED_HOSTS else "localhost:8000"
            scheme = "https" if not settings.DEBUG else "http"
            activation_link = f"{scheme}://{base_url}/api/users/activate/confirm/?uid={uidb64}&token={token}"
            subject = "Activate your CLMS account"
            message = f"Hi,\n\nPlease activate your account by clicking the link:\n{activation_link}\n\nIf you did not create this account, please ignore this email."
            try:
                send_mail(
                    subject,
                    message,
                    getattr(settings, "DEFAULT_FROM_EMAIL", "no-reply@localhost"),
                    [user.email],
                    fail_silently=True,
                )
            except Exception:
                pass
        except Exception:
            pass


class MeView(generics.RetrieveUpdateAPIView):
    """Return or update the currently authenticated user's data."""
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    """Blacklist refresh token to logout user."""
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh") or request.data.get("refresh_token")
            if not refresh_token:
                return Response({"detail": "Refresh token required."}, status=status.HTTP_400_BAD_REQUEST)

            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetView(APIView):
    """Trigger Django password-reset email for the supplied address.

    This endpoint is intentionally permissive and returns 200 even when the
    email address is not associated with a user to avoid account enumeration.
    """
    permission_classes = (AllowAny,)

    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        form = PasswordResetForm(data={"email": email})
        # PasswordResetForm.save() will only send email to matching users; it
        # does not reveal whether a user exists. Use request to build absolute URLs.
        try:
            form.save(
                request=request,
                use_https=request.is_secure(),
                from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None),
                email_template_name="registration/password_reset_email.html",
                subject_template_name="registration/password_reset_subject.txt",
            )
        except Exception:
            # Do not surface internal email/backend errors to the client.
            pass

        return Response({"detail": "If an account with that email exists, password reset instructions have been sent."}, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    """Confirm a password reset using uidb64 and token and set a new password.

    Expected POST body: { "uid": "<uidb64>", "token": "<token>", "new_password": "...", "new_password_confirm": "..." }
    """
    permission_classes = (AllowAny,)

    def post(self, request):
        uidb64 = request.data.get("uid")
        token = request.data.get("token")
        new_password = request.data.get("new_password")
        new_password_confirm = request.data.get("new_password_confirm")

        if not uidb64 or not token or not new_password:
            return Response({"detail": "Missing parameters."}, status=status.HTTP_400_BAD_REQUEST)

        if new_password != new_password_confirm:
            return Response({"detail": "Passwords do not match."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User._default_manager.get(pk=uid)
        except Exception:
            return Response({"detail": "Invalid password reset link."}, status=status.HTTP_400_BAD_REQUEST)

        if default_token_generator.check_token(user, token):
            try:
                user.set_password(new_password)
                user.save()
                return Response({"detail": "Password has been reset."}, status=status.HTTP_200_OK)
            except Exception as e:
                return Response({"detail": "Failed to set new password."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        else:
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)


class ActivationResendView(APIView):
    """Resend activation email. Always returns 200 to avoid enumeration."""
    permission_classes = (AllowAny,)

    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User._default_manager.get(email=email)
        except User.DoesNotExist:
            return Response({"detail": "If the account exists, an activation email has been sent."}, status=status.HTTP_200_OK)
        if user.is_active:
            return Response({"detail": "Account is already activated."}, status=status.HTTP_200_OK)
        try:
            uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            base_url = settings.ALLOWED_HOSTS[0] if settings.ALLOWED_HOSTS else "localhost:8000"
            scheme = "https" if not settings.DEBUG else "http"
            activation_link = f"{scheme}://{base_url}/api/users/activate/confirm/?uid={uidb64}&token={token}"
            subject = "Activate your CLMS account"
            message = f"Please activate your account:\n{activation_link}"
            send_mail(subject, message, getattr(settings, "DEFAULT_FROM_EMAIL", "no-reply@localhost"), [user.email], fail_silently=True)
        except Exception:
            pass
        return Response({"detail": "If the account exists, an activation email has been sent."}, status=status.HTTP_200_OK)


class ActivationConfirmView(APIView):
    """Confirm activation with uid and token; activates the user."""
    permission_classes = (AllowAny,)

    def get(self, request):
        uidb64 = request.query_params.get("uid")
        token = request.query_params.get("token")
        if not uidb64 or not token:
            return Response({"detail": "Missing parameters."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User._default_manager.get(pk=uid)
        except Exception:
            return Response({"detail": "Invalid activation link."}, status=status.HTTP_400_BAD_REQUEST)
        if default_token_generator.check_token(user, token):
            try:
                user.is_active = True
                user.save()
                return Response({"detail": "Account activated. You may now sign in."}, status=status.HTTP_200_OK)
            except Exception:
                return Response({"detail": "Failed to activate account."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        user = getattr(self, "user", None)
        if user and not user.is_active:
            raise AuthenticationFailed("Account is not activated. Check your email for the activation link.")
        return data
