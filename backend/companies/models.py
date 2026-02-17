from django.db import models


class Company(models.Model):
    name = models.CharField(max_length=255)
    registration_number = models.CharField(max_length=100, unique=True)
    license_number = models.CharField(max_length=100)
    license_expiry_date = models.DateField()
    country = models.CharField(max_length=100)
    status = models.CharField(max_length=50, default="Active")  # Active, Suspended

    def __str__(self):
        return self.name
