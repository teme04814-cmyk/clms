from rest_framework import serializers
from .models import Vehicle


class VehicleSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    registeredAt = serializers.DateTimeField(source="registered_at", read_only=True)

    class Meta:
        model = Vehicle
        fields = ("id", "owner", "status", "data", "registeredAt", "vin", "make", "model", "year")
        read_only_fields = ("id", "owner", "registeredAt")
