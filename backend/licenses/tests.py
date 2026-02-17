from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model


class LicenseTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(email="licuser@example.com", username="licuser", password="pass1234")
        r = self.client.post("/api/users/token/", {"email": "licuser@example.com", "password": "pass1234"}, format="json")
        self.token = r.data.get("access")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_create_license(self):
        data = {"license_type": "contractor", "data": {"company": "Acme Co"}}
        r = self.client.post("/api/licenses/", data, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["license_type"], "contractor")
