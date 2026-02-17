# Backend API Reference - Photo Upload Endpoints

## Authentication

All endpoints require JWT Bearer Token authentication except login/register.

```
Authorization: Bearer <your_jwt_token>
```

## User Profile Photo

### Upload Profile Photo

Upload a photo for the authenticated user's profile.

**Endpoint:** `POST /api/users/upload_profile_photo/`

**Authentication:** Required

**Request:**

```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "profile_photo=@photo.jpg" \
  http://localhost:8000/api/users/upload_profile_photo/
```

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| profile_photo | File | Yes | Image file (JPEG, PNG, GIF, WebP) |

**Success Response (201 Created):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1234567890",
  "role": "user",
  "is_verified": false,
  "profile_photo": "/media/profile_photos/2024/01/20/photo_abc123.jpg",
  "profile_photo_url": "http://localhost:8000/media/profile_photos/2024/01/20/photo_abc123.jpg",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

**Error Responses:**

400 Bad Request - No photo provided:

```json
{
  "error": "No photo provided"
}
```

400 Bad Request - Invalid file type:

```json
{
  "error": "Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed."
}
```

400 Bad Request - File too large:

```json
{
  "error": "File too large. Maximum size is 5MB."
}
```

401 Unauthorized:

```json
{
  "detail": "Authentication credentials were not provided."
}
```

---

## License Photo

### Upload License Photo

Upload a photo for a specific license.

**Endpoint:** `POST /api/licenses/{license_id}/upload_photo/`

**Authentication:** Required (License owner or admin)

**URL Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| license_id | UUID | ID of the license |

**Request:**

```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "license_photo=@photo.jpg" \
  http://localhost:8000/api/licenses/550e8400-e29b-41d4-a716-446655440000/upload_photo/
```

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| license_photo | File | Yes | Image file (JPEG, PNG, GIF, WebP) |

**Success Response (200 OK):**

```json
{
  "id": "660e8400-e29b-41d4-a716-446655440001",
  "user": "550e8400-e29b-41d4-a716-446655440000",
  "user_email": "user@example.com",
  "application": null,
  "license_type": "Contractor License",
  "license_number": "LIC-2024-001",
  "status": "active",
  "status_display": "Active",
  "issued_date": "2024-01-15",
  "expiry_date": "2025-01-15",
  "issued_by": "550e8400-e29b-41d4-a716-446655440002",
  "issued_by_email": "admin@example.com",
  "license_data": {
    "applicantName": "John Doe",
    "companyName": "ABC Construction"
  },
  "license_photo": "/media/license_photos/2024/01/20/photo_def456.jpg",
  "license_photo_url": "http://localhost:8000/media/license_photos/2024/01/20/photo_def456.jpg",
  "qr_code_data": "https://localhost:3000/verify?id=LIC-2024-001",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

**Error Responses:**

403 Forbidden:

```json
{
  "detail": "Permission denied"
}
```

404 Not Found:

```json
{
  "detail": "Not found."
}
```

---

## Application Photo

### Upload Application Photo

Upload a photo for a specific application.

**Endpoint:** `POST /api/applications/{application_id}/upload_photo/`

**Authentication:** Required (Application owner or admin)

**URL Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| application_id | UUID | ID of the application |

**Request:**

```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "applicant_photo=@photo.jpg" \
  http://localhost:8000/api/applications/770e8400-e29b-41d4-a716-446655440002/upload_photo/
```

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| applicant_photo | File | Yes | Image file (JPEG, PNG, GIF, WebP) |

**Success Response (200 OK):**

```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "user": "550e8400-e29b-41d4-a716-446655440000",
  "user_email": "user@example.com",
  "application_type": "contractor",
  "application_type_display": "Contractor License",
  "status": "draft",
  "status_display": "Draft",
  "application_data": {
    "applicantName": "John Doe",
    "companyName": "ABC Construction Ltd",
    "address": "123 Main St, City, State 12345",
    "dateOfBirth": "1990-01-15"
  },
  "applicant_photo": "/media/applicant_photos/2024/01/20/photo_ghi789.jpg",
  "applicant_photo_url": "http://localhost:8000/media/applicant_photos/2024/01/20/photo_ghi789.jpg",
  "submitted_at": null,
  "reviewed_at": null,
  "reviewed_by": null,
  "reviewed_by_email": null,
  "review_comments": "",
  "rejection_reason": "",
  "reviews": [],
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-20T14:45:00Z"
}
```

**Note:** Applications now support a dedicated `subtype` field (database column) for finer-grained categorization (for example: `grade-a`, `specialized`). When creating an application you can provide `subtype` either as a top-level field in the JSON payload or within `application_data`/`data` as `subtype`. The API will persist `subtype` to the `subtype` field and also keep the original `data` JSON.

**Error Responses:**

403 Forbidden:

```json
{
  "detail": "Permission denied"
}
```

404 Not Found:

```json
{
  "detail": "Not found."
}
```

---

## File Validation

### Supported Formats

- JPEG (.jpg, .jpeg) - image/jpeg
- PNG (.png) - image/png
- GIF (.gif) - image/gif
- WebP (.webp) - image/webp

### Size Limits

- Maximum file size: 5MB (5,242,880 bytes)
- Recommended: 500KB - 2MB for optimal performance

### File Naming

Uploaded files are automatically renamed to prevent conflicts:

```
profile_photos/2024/01/20/filename_abc123.jpg
license_photos/2024/01/20/filename_def456.jpg
applicant_photos/2024/01/20/filename_ghi789.jpg
```

---

## Response Fields

### Photo URL Fields

All responses include two photo fields:

| Field              | Type         | Description            |
| ------------------ | ------------ | ---------------------- |
| `{type}_photo`     | String (URL) | Relative path to photo |
| `{type}_photo_url` | String (URL) | Absolute URL to photo  |

**Example:**

```json
{
  "profile_photo": "/media/profile_photos/2024/01/20/photo.jpg",
  "profile_photo_url": "http://localhost:8000/media/profile_photos/2024/01/20/photo.jpg"
}
```

---

## Rate Limiting

No explicit rate limiting is configured. Configure in Django settings if needed:

```python
REST_FRAMEWORK = {
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle'
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '100/hour',
        'user': '1000/hour'
    }
}
```

---

## Pagination

Photo endpoints return single objects, not paginated lists.

---

## CORS

CORS is configured for:

- http://localhost:3000
- http://localhost:8000
- Environment variable: `FRONTEND_URL`

Add additional origins in `settings.py`:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:8000",
    "https://yourdomain.com",
]
```

---

## Error Codes

| Code | Meaning      | Common Cause                      |
| ---- | ------------ | --------------------------------- |
| 200  | OK           | Successful photo upload           |
| 201  | Created      | Successful profile photo creation |
| 400  | Bad Request  | Invalid file type or size         |
| 401  | Unauthorized | Missing or invalid token          |
| 403  | Forbidden    | User doesn't have permission      |
| 404  | Not Found    | Resource doesn't exist            |
| 500  | Server Error | Server error during upload        |

---

## Examples

### Using Python Requests

```python
import requests

# Get JWT token
auth_response = requests.post(
    'http://localhost:8000/api/users/token/',
    json={'email': 'user@example.com', 'password': 'password123'}
)
token = auth_response.json()['access']

# Upload profile photo
headers = {'Authorization': f'Bearer {token}'}
files = {'profile_photo': open('photo.jpg', 'rb')}
response = requests.post(
    'http://localhost:8000/api/users/upload_profile_photo/',
    headers=headers,
    files=files
)
print(response.json())
```

### Using JavaScript Fetch

```javascript
async function uploadProfilePhoto(token, photoFile) {
  const formData = new FormData();
  formData.append("profile_photo", photoFile);

  const response = await fetch(
    "http://localhost:8000/api/users/upload_profile_photo/",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );
  return response.json();
}
```

### Using cURL

```bash
TOKEN="your_jwt_token_here"

# Upload profile photo
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -F "profile_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/users/upload_profile_photo/

# Upload license photo
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -F "license_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/licenses/{license_id}/upload_photo/

# Upload application photo
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -F "applicant_photo=@/path/to/photo.jpg" \
  http://localhost:8000/api/applications/{app_id}/upload_photo/
```

---

## Troubleshooting

### 400 Bad Request

1. Verify file format is supported (JPEG, PNG, GIF, WebP)
2. Check file size is under 5MB
3. Ensure file actually contains image data
4. Verify form parameter name matches endpoint

### 401 Unauthorized

1. Check JWT token is valid: `Authorization: Bearer <token>`
2. Verify token hasn't expired (typically 1 hour)
3. Generate new token if needed

### 403 Forbidden

1. Verify user owns the resource
2. Check user role for admin endpoints
3. Ensure proper request authentication

### 404 Not Found

1. Verify resource ID is correct
2. Check resource exists before uploading photo
3. Verify ID format (should be UUID)

### File Upload Hangs

1. Check network connection
2. Verify server is running
3. Check file size (may be too large)
4. Review server logs for errors
