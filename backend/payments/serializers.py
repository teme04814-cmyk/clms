from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    payer = serializers.ReadOnlyField(source="payer.username")
    license_number = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    license = serializers.PrimaryKeyRelatedField(read_only=True)
    application = serializers.PrimaryKeyRelatedField(read_only=True)
    payment_method = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    transaction_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = Payment
        fields = ("id", "payer", "amount", "currency", "status", "payment_method", "transaction_id", "metadata", "license", "license_number", "application", "paid_at", "created_at")
        read_only_fields = ("id", "payer", "license", "application", "paid_at", "created_at")
