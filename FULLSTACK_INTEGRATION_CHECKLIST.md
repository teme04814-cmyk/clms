# Fullstack Integration Checklist

## Backend API Endpoints Summary

### ✅ Users API

- `POST /api/users/` - Create user (Register)
- `POST /api/users/token/` - Login (Get JWT tokens)
- `POST /api/users/token/refresh/` - Refresh access token
- `GET /api/users/me/` - Get current user profile
- `POST /api/users/{id}/change_password/` - Change password

### ✅ Licenses API

- `GET /api/licenses/` - List all licenses (filtered by user if not admin)
- `POST /api/licenses/` - Create new license
- `GET /api/licenses/{id}/` - Get license details
- `PATCH /api/licenses/{id}/` - Update license
- `POST /api/licenses/{id}/request_renewal/` - Request renewal
- `POST /api/licenses/{id}/approve_renewal/` - Approve renewal (admin)
- `GET /api/licenses/verify/?license_number=XXX` - Verify license (public)

### ✅ Applications API

- `GET /api/applications/` - List applications (filtered by user if not admin)
- `POST /api/applications/` - Create application
- `GET /api/applications/{id}/` - Get application details
- `PATCH /api/applications/{id}/` - Update application
- `POST /api/applications/{id}/submit/` - Submit for review
- `POST /api/applications/{id}/review/` - Review application (admin)

### ✅ Documents API

- `GET /api/documents/` - List documents
- `POST /api/documents/upload/` - Upload document
- `DELETE /api/documents/{id}/` - Delete document

### ✅ Partnerships API

- `GET /api/partnerships/` - List partnerships
- `POST /api/partnerships/` - Create partnership
- `GET /api/partnerships/{id}/` - Get partnership details

### ✅ Vehicles API

- `GET /api/vehicles/` - List vehicles
- `POST /api/vehicles/` - Create vehicle
- `GET /api/vehicles/{id}/` - Get vehicle details

### ✅ Analytics API

- `GET /api/analytics/dashboard/` - Get dashboard metrics
- `GET /api/analytics/statistics/` - Get statistics

## Frontend Data Fetching Status

### ✅ Ready to Fetch

- Login Form - ✅ Uses `authApi.login()`
- Dashboard - Partially Ready (needs to fetch user data and stats)
- Licenses Page - NOT READY (using mock data)
- Applications Page - NOT READY (using localStorage fallback)
- Admin Applications - NOT READY (using mock data)

### 🔴 Issues to Fix

1. **Licenses Page** - Currently shows hardcoded mock data. Needs to:
   - Fetch licenses using `licensesApi.list()`
   - Display real license data from backend

2. **Applications Page** - Currently falls back to localStorage. Needs to:
   - Fetch applications using `applicationsApi.list()`
   - Display real application data from backend

3. **Admin Pages** - Currently showing mock data. Need to:
   - Implement proper API calls
   - Add admin permission checks

4. **Dashboard** - Currently shows hardcoded stats. Needs to:
   - Fetch user profile using `authApi.getCurrentUser()`
   - Fetch analytics using `analyticsApi.getDashboard()`
   - Display real metrics

## Environment Configuration

### Required Environment Variables

```
NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000  (or production URL)
```

## Backend Missing Implementations

### Users App Issues

- ✅ `/api/users/register/` endpoint present (`POST /api/users/`) and mapped
- ✅ `/api/users/logout/` endpoint implemented and blacklists refresh tokens

### Applications Subtype

- ✅ `subtype` persisted on the `Application` model and normalized from payload (`subtype` top-level or inside `data`)

### Action Items

1. Fix register endpoint mapping
2. Implement logout endpoint
3. Update Django-client to use correct endpoints

## Data Flow Verification

### Auth Flow

1. User submits email/password → POST `/api/users/token/`
2. Backend returns `{access: string, refresh: string}`
3. Frontend stores tokens in localStorage
4. Frontend stores user data in localStorage
5. Subsequent requests use Bearer token

### Licenses Flow

1. Frontend requests GET `/api/licenses/`
2. Backend returns filtered licenses based on user role
3. Frontend displays licenses

### Applications Flow

1. Frontend requests GET `/api/applications/`
2. Backend returns filtered applications
3. Frontend displays applications with status badges

## Testing Checklist

- [ ] Backend migrations run successfully
- [ ] Django server starts without errors
- [ ] User registration works
- [ ] User login works and returns tokens
- [ ] Frontend can fetch licenses
- [ ] Frontend can fetch applications
- [ ] Frontend can fetch dashboard stats
- [ ] Token refresh works on 401
- [ ] Protected endpoints require auth

## Next Steps

1. Update frontend pages to use real API calls
2. Remove mock data and localStorage fallbacks
3. Implement admin permission checks
4. Test full auth flow
5. Test all CRUD operations
