from rest_framework import viewsets, permissions
from .models import Document
from .serializers import DocumentSerializer


class IsUploaderOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.uploader == request.user


class DocumentViewSet(viewsets.ModelViewSet):
    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated, IsUploaderOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        if getattr(user, "is_staff", False):
            return Document.objects.all()
        return Document.objects.filter(uploader=user)

    def perform_create(self, serializer):
        serializer.save(uploader=self.request.user)
