# Backend Photo Upload Implementation

## Overview

Backend implementation for photo upload feature across the Construction License Management System. This includes profile photos for users, photos for license applications, and photos attached to issued licenses.

## Database Models Updated

### 1. CustomUser Model (`/backend/apps/users/models.py`)

**New Field:**
```python
profile_photo = models.ImageField(
    upload_to='profile_photos/%Y/%m/%d/',
    null=True,
    blank=True,
    max_length=500
)
```

**Migration:** `0002_add_profile_photo.py`

### 2. License Model (`/backend/apps/licenses/models.py`)

**New Field:**
```python
license_photo = models.ImageField(
    upload_to='license_photos/%Y/%m/%d/',
    null=True,
    blank=True,
    max_length=500
)
```

**Migration:** `0002_add_license_photo.py`

### 3. Application Model (`/backend/apps/applications/models.py`)

**New Field:**
```python
applicant_photo = models.ImageField(
    upload_to='applicant_photos/%Y/%m/%d/',
    null=True,
    blank=True,
    max_length=500
)
```

**Migration:** `0002_add_applicant_photo.py`

## File Storage

- **Profile Photos:** `/media/profile_photos/YYYY/MM/DD/`
- **License Photos:** `/media/license_photos/YYYY/MM/DD/`
- **Applicant Photos:** `/media/applicant_photos/YYYY/MM/DD/`

Media files are served from the `/media/` URL endpoint configured in `settings.py`.

## API Endpoints

### User Profile Photo Upload

**Endpoint:** `POST /api/users/upload_profile_photo/`

**Authentication:** Required (JWT Bearer Token)

**Request Format:**
```
Content-Type: multipart/form-data

Form Data:
- profile_photo: File (JPEG, PNG, GIF, WebP)
```

**Response (201 Created):**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1234567890",
  "profile_photo": "/media/profile_photos/2024/01/20/photo.jpg",
  "profile_photo_url": "http://localhost:8000/media/profile_photos/2024/01/20/photo.jpg",
  "role": "user",
  "is_verified": false,
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

**Error Response (400 Bad Request):**
```json
{
  "error": "No photo provided"
}
```

**Validation Rules:**
- File types: JPEG, PNG, GIF, WebP only
- Maximum file size: 5MB
- Content-Type must match actual file

### License Photo Upload

**Endpoint:** `POST /api/licenses/{license_id}/upload_photo/`

**Authentication:** Required (License owner or admin)

**Request Format:**
```
Content-Type: multipart/form-data

Form Data:
- license_photo: File (JPEG, PNG, GIF, WebP)
```

**Response (200 OK):**
```json
{
  "id": "uuid",
  "user": "uuid",
  "user_email": "user@example.com",
  "license_type": "Contractor License",
  "license_number": "LIC-2024-001",
  "status": "active",
  "issued_date": "2024-01-15",
  "expiry_date": "2025-01-15",
  "license_photo": "/media/license_photos/2024/01/20/photo.jpg",
  "license_photo_url": "http://localhost:8000/media/license_photos/2024/01/20/photo.jpg",
  "qr_code_data": "...",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

### Application Photo Upload

**Endpoint:** `POST /api/applications/{application_id}/upload_photo/`

**Authentication:** Required (Application owner or admin)

**Request Format:**
```
Content-Type: multipart/form-data

Form Data:
- applicant_photo: File (JPEG, PNG, GIF, WebP)
```

**Response (200 OK):**
```json
{
  "id": "uuid",
  "user": "uuid",
  "user_email": "user@example.com",
  "application_type": "contractor",
  "status": "draft",
  "application_data": { ... },
  "applicant_photo": "/media/applicant_photos/2024/01/20/photo.jpg",
  "applicant_photo_url": "http://localhost:8000/media/applicant_photos/2024/01/20/photo.jpg",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

## Serializers

### UserSerializer

Updated to include:
- `profile_photo` - ImageField
- `profile_photo_url` - SerializerMethodField (absolute URL)

### LicenseSerializer

Updated to include:
- `license_photo` - ImageField
- `license_photo_url` - SerializerMethodField (absolute URL)

### LicensePhotoUploadSerializer

Validates and handles license photo uploads:
- File type validation
- File size validation (5MB max)
- Content-Type verification

### ApplicationSerializer

Updated to include:
- `applicant_photo` - ImageField
- `applicant_photo_url` - SerializerMethodField (absolute URL)

### ApplicationPhotoUploadSerializer

Validates and handles applicant photo uploads:
- File type validation
- File size validation (5MB max)
- Content-Type verification

## View Set Actions

### UserViewSet

**New Action:**
```python
@action(detail=False, methods=['post'])
def upload_profile_photo(self, request):
    """Upload user profile photo."""
```

### LicenseViewSet

**New Action:**
```python
@action(detail=True, methods=['post'])
def upload_photo(self, request, pk=None):
    """Upload license photo."""
```

### ApplicationViewSet

**New Action:**
```python
@action(detail=True, methods=['post'])
def upload_photo(self, request, pk=None):
    """Upload applicant photo."""
```

## Deployment Instructions

### 1. Run Migrations

```bash
cd backend
python manage.py migrate users
python manage.py migrate licenses
python manage.py migrate applications
```

### 2. Verify Media Configuration

Settings (`/backend/config/settings.py`):
```python
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
```

URL Configuration (`/backend/config/urls.py`):
```python
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
```

### 3. Create Media Directory

```bash
mkdir -p backend/media
mkdir -p backend/media/profile_photos
mkdir -p backend/media/license_photos
mkdir -p backend/media/applicant_photos
```

### 4. Set Permissions

```bash
chmod 755 backend/media
chmod 755 backend/media/profile_photos
chmod 755 backend/media/license_photos
chmod 755 backend/media/applicant_photos
```

## Security Considerations

### File Validation

All endpoints validate:
1. **File Type**: Only JPEG, PNG, GIF, WebP allowed
2. **File Size**: Maximum 5MB
3. **Content-Type**: Must match file extension
4. **MIME Type**: Verified against allowed types

### Permission Checks

- Users can only upload photos to their own profiles
- Users can only upload photos to their own applications
- Users can only upload photos to licenses they own
- Admins can upload photos to any resource

### Storage Security

- Files stored outside web root
- Timestamped directories prevent overwrites
- Original filenames preserved
- Access controlled via URL routing

## Testing

### Manual Testing with cURL

**Upload Profile Photo:**
```bash
curl -X POST \
  -H "Authorization: Bearer <TOKEN>" \
  -F "profile_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/users/upload_profile_photo/
```

**Upload License Photo:**
```bash
curl -X POST \
  -H "Authorization: Bearer <TOKEN>" \
  -F "license_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/licenses/{license_id}/upload_photo/
```

**Upload Applicant Photo:**
```bash
curl -X POST \
  -H "Authorization: Bearer <TOKEN>" \
  -F "applicant_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/applications/{app_id}/upload_photo/
```

### Python Testing

```python
import requests
from rest_framework.test import APIClient

client = APIClient()
client.credentials(HTTP_AUTHORIZATION='Bearer <TOKEN>')

# Upload profile photo
with open('photo.jpg', 'rb') as f:
    response = client.post(
        '/api/users/upload_profile_photo/',
        {'profile_photo': f},
        format='multipart'
    )

print(response.status_code)  # 201
print(response.data['profile_photo_url'])
```

## Frontend Integration

### API Client Methods

The frontend's `django-client.ts` includes:

```typescript
// Upload profile photo
await authApi.uploadProfilePhoto(photoFile)

// Upload license photo
await licensesApi.uploadPhoto(licenseId, photoFile)

// Upload application photo
await applicationsApi.uploadPhoto(applicationId, photoFile)
```

### Base64 to File Conversion

For browsers sending base64 images:

```typescript
const base64 = "data:image/jpeg;base64,..."
const blob = await fetch(base64).then(r => r.blob())
const formData = new FormData()
formData.append('profile_photo', blob, 'photo.jpg')
```

## Error Handling

### Common Errors

**400 Bad Request - No Photo:**
```json
{"error": "No photo provided"}
```

**400 Bad Request - Invalid Type:**
```json
{"error": "Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed."}
```

**400 Bad Request - File Too Large:**
```json
{"error": "File too large. Maximum size is 5MB."}
```

**403 Forbidden:**
```json
{"detail": "Permission denied"}
```

**404 Not Found:**
```json
{"detail": "Not found"}
```

## Database Backups

Before deploying, backup existing data:

```bash
pg_dump construction_license > backup_before_photo_update.sql
```

After migration:

```bash
pg_dump construction_license > backup_after_photo_update.sql
```

## Troubleshooting

### Photos Not Uploading

1. Check media directory permissions: `ls -la backend/media/`
2. Verify `MEDIA_URL` and `MEDIA_ROOT` in settings
3. Ensure file size < 5MB
4. Verify file format is supported (JPEG, PNG, GIF, WebP)

### 404 on Photo URLs

1. Verify static media serving is enabled in URLs
2. Check `DEBUG = True` for development
3. Verify `MEDIA_ROOT` directory exists and is writable

### Permission Denied

1. Verify JWT token is valid
2. Check user role for admin-only operations
3. Ensure user owns the resource

### Migration Errors

```bash
# Rollback migration if needed
python manage.py migrate users 0001

# Re-run migrations
python manage.py migrate
```

## References

- Django ImageField: https://docs.djangoproject.com/en/4.2/ref/models/fields/#imagefield
- DRF File Upload: https://www.django-rest-framework.org/api-guide/parsers/#fileuploadparser
- Pillow (Image Library): https://pillow.readthedocs.io/
