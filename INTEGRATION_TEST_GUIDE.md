# Fullstack Integration Testing Guide

## System Architecture Overview

```
Frontend (Next.js 16)          Backend (Django REST)
├── app/                       ├── /api/users/
├── components/                ├── /api/licenses/
├── lib/                       ├── /api/applications/
└── public/                    ├── /api/documents/
                               ├── /api/partnerships/
                               ├── /api/vehicles/
                               └── /api/analytics/
```

## Backend Setup (Django)

### 1. Start Django Server
```bash
cd backend
python manage.py migrate
python manage.py runserver
```

The backend should be running on `http://localhost:8000`

### 2. Verify Backend is Working
```bash
# Test API endpoint
curl http://localhost:8000/api/users/
# Should return 401 Unauthorized (expected - requires auth)
```

## Frontend Configuration

### 1. Set Environment Variables
Create `.env.local` in the project root:
```
NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000
```

### 2. Start Frontend
```bash
npm run dev
# or
yarn dev
```

Frontend should be available at `http://localhost:3000`

## Integration Flow Testing

### Phase 1: Authentication Flow

#### Test 1.1: User Registration
1. Go to `http://localhost:3000/register`
2. Fill in registration form:
   - Email: `testuser@example.com`
   - Username: `testuser`
   - Password: `TestPassword123!`
   - First Name: `Test`
   - Phone: `555-1234`
3. Click "Register"
4. **Expected**: Success message and redirect to login

#### Test 1.2: User Login
1. Go to `http://localhost:3000/login`
2. Enter credentials:
   - Email: `testuser@example.com`
   - Password: `TestPassword123!`
3. Click "Sign In"
4. **Expected**: 
   - Tokens stored in localStorage under `clms_tokens`
   - User data stored in localStorage under `clms_user`
   - Redirected to `/dashboard`

#### Test 1.3: Token Persistence
1. After login, refresh the page
2. **Expected**: Dashboard loads without re-login (session persists)

### Phase 2: User Dashboard

#### Test 2.1: Dashboard Load
1. Go to `/dashboard`
2. **Expected**:
   - User's name displays in header
   - Quick stats cards visible
   - Navigation options available

#### Test 2.2: Protected Route Access
1. Clear localStorage (`clms_tokens` and `clms_user`)
2. Manually navigate to `http://localhost:3000/dashboard`
3. **Expected**: Redirected to `/login`

### Phase 3: Licenses Feature

#### Test 3.1: Fetch and Display Licenses
1. From dashboard, click "My Licenses"
2. **Expected**:
   - Page loads with spinner initially
   - Licenses from backend are displayed
   - Or "No licenses issued yet" if none exist

#### Test 3.2: License Details
1. Click on a license card
2. **Expected**: Detailed license view with:
   - License number
   - Issue/expiry dates
   - Status badge
   - QR code download option
   - Certificate download
   - Renewal button

#### Test 3.3: License Renewal
1. Click "Renew License" button
2. **Expected**: Navigates to renewal flow
3. Complete renewal application
4. **Expected**: Success message and license list updates

### Phase 4: Applications Feature

#### Test 4.1: List Applications
1. From dashboard, click "My Applications"
2. **Expected**:
   - Applications from backend are listed
   - Or "No applications yet" if none exist
   - Status badges show correctly (pending/approved/rejected)

#### Test 4.2: Create New Application
1. Click "New Application" or go to apply page
2. Select application type (Contractor/Professional/Import-Export)
3. Fill in required fields
4. **Expected**: 
   - Form validates correctly
   - Success message on submission
   - Application appears in list

#### Test 4.3: Application Status Updates
1. Create an application
2. In admin panel, approve/reject it
3. Refresh user's applications page
4. **Expected**: Status updated immediately

### Phase 5: Admin Features

#### Test 5.1: Access Admin Panel
1. Log in as admin user
2. Navigate to `http://localhost:3000/admin`
3. **Expected**: Admin dashboard loads

#### Test 5.2: Review Applications
1. Go to Admin > Applications
2. **Expected**:
   - All applications displayed
   - Filter/search functionality works
   - Click "Review" to view details

#### Test 5.3: Admin Actions
1. Click on an application
2. **Expected**: Approve/Reject buttons visible
3. Click "Approve"
4. **Expected**: Status changes to approved

### Phase 6: Data Persistence

#### Test 6.1: Multi-User Scenario
1. Log out from user account
2. Log in with different user
3. **Expected**: See only that user's applications/licenses

#### Test 6.2: Logout
1. Click "Logout"
2. **Expected**:
   - Tokens cleared from localStorage
   - Redirected to login page
   - Cannot access protected routes

## Network Testing

### Using Browser DevTools

#### Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Perform an action (login, fetch licenses)
4. **Expected**:
   - Requests to `http://localhost:8000/api/...`
   - Response status 200-201 for success
   - JWT token in Authorization header
   - Proper error handling (400, 401, 500)

#### Storage Tab
1. Open DevTools > Application > Local Storage
2. **Expected**: Should see:
   - `clms_tokens`: `{access: "...", refresh: "..."}`
   - `clms_user`: User object

### API Error Handling

#### Test Invalid Token
1. Modify token in localStorage to invalid value
2. Perform an action
3. **Expected**:
   - 401 response
   - Token refresh attempted
   - If refresh fails, redirect to login

#### Test Network Timeout
1. Stop Django server
2. Try to fetch licenses
3. **Expected**: Graceful error message

## Common Issues & Solutions

### Issue 1: CORS Errors
**Symptoms**: Browser blocks requests to backend
**Solution**:
```python
# backend/config/settings.py
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
```

### Issue 2: Tokens Not Stored
**Symptoms**: Login succeeds but tokens not in localStorage
**Solution**: 
- Check browser console for errors
- Verify `setTokens()` is being called after login
- Check localStorage key names match `clms_tokens`

### Issue 3: 401 on API Requests
**Symptoms**: Authenticated requests return 401
**Solution**:
- Check token in localStorage is valid
- Verify Authorization header format: `Bearer {token}`
- Check token expiry (JWT tokens have exp claim)

### Issue 4: Data Not Loading
**Symptoms**: Licenses/applications pages show loading forever
**Solution**:
- Check backend is running
- Check API endpoint exists and returns data
- Check browser console for fetch errors
- Verify user has required permissions

## Performance Testing

### Load Times
1. Open DevTools > Performance
2. Record page navigation
3. **Expected**:
   - Dashboard loads in < 2 seconds
   - Licenses list loads in < 1 second
   - No layout shifts or janky animations

### Network Performance
1. DevTools > Network > Throttle to "Slow 3G"
2. Navigate through app
3. **Expected**: App remains usable, shows appropriate loading states

## Security Testing

### Token Expiry
1. Wait for access token to expire
2. Perform an action
3. **Expected**:
   - Token refresh automatically
   - Request succeeds without user interaction
   - Or graceful redirect to login if refresh fails

### XSS Prevention
1. Try submitting forms with `<script>alert('xss')</script>`
2. **Expected**: Script tags are escaped/sanitized

### CSRF Protection
1. All POST/PUT/DELETE requests should include CSRF token
2. Check Django middleware handles it
3. **Expected**: Requests succeed without errors

## Checklist

- [ ] Backend migrations run successfully
- [ ] Django server starts without errors
- [ ] Frontend loads at localhost:3000
- [ ] User registration works
- [ ] User login works
- [ ] Tokens stored in localStorage
- [ ] Dashboard displays correctly
- [ ] Licenses list loads from API
- [ ] Applications list loads from API
- [ ] Can create new application
- [ ] Can upload documents
- [ ] Admin can approve/reject
- [ ] Admin actions reflect in user view
- [ ] Logout clears session
- [ ] Token refresh works
- [ ] Error messages display properly
- [ ] Loading states show correctly
- [ ] Network errors handled gracefully

## Next Steps After Testing

1. **If all tests pass**: Deploy to staging environment
2. **If issues found**: 
   - Check error logs in browser console and server terminal
   - Review API responses in Network tab
   - Verify environment variables are set
   - Ensure database migrations are complete

3. **Before production**:
   - Set `NEXT_PUBLIC_DJANGO_API_URL` to production backend
   - Enable HTTPS
   - Set `DEBUG=False` in Django
   - Configure proper CORS origins
   - Set secure cookie flags
