from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from django.urls import reverse

User = get_user_model()

class UserProfileUpdateTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpassword',
            first_name='Test',
            last_name='User'
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.url = reverse('me')

    def test_update_profile_json(self):
        data = {
            'first_name': 'Updated',
            'last_name': 'Name',
            'phone': '1234567890'
        }
        response = self.client.patch(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, 'Updated')
        self.assertEqual(self.user.last_name, 'Name')
        self.assertEqual(self.user.phone, '1234567890')

    def test_update_profile_multipart(self):
        # Test file upload if needed, but JSON update is the critical part for text fields
        # For photo, we need a dummy image
        from django.core.files.uploadedfile import SimpleUploadedFile
        
        image = SimpleUploadedFile(
            "test_image.jpg", 
            b"\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x00\x00\x00\x21\xf9\x04\x01\x0a\x00\x01\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x4c\x01\x00\x3b", 
            content_type="image/jpeg"
        )
        
        data = {
            'profile_photo': image,
            'phone': '9876543210'
        }
        
        # Multipart format is default when data contains files
        response = self.client.patch(self.url, data, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.phone, '9876543210')
        self.assertTrue(bool(self.user.profile_photo))
