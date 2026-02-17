# Quick Start: Running the Fullstack Application

## 🚀 Start in 5 Minutes

### Step 1: Terminal A - Start Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Expected Output:**
```
Starting development server at http://127.0.0.1:8000/
Quit the server with CONTROL-C.
```

### Step 2: Terminal B - Start Frontend
```bash
npm install
npm run dev
```

**Expected Output:**
```
Local:        http://localhost:3000
```

### Step 3: Open Browser
Navigate to `http://localhost:3000`

## ✅ Quick Test Sequence

### 1. Register (2 min)
- Go to `http://localhost:3000/register`
- Fill in form:
  - Email: `test@example.com`
  - Username: `testuser`
  - Password: `Test123!`
  - First Name: `John`
  - Phone: `555-1234`
- Click Register

### 2. Login (1 min)
- Go to `http://localhost:3000/login`
- Email: `test@example.com`
- Password: `Test123!`
- Click Sign In

### 3. View Dashboard (1 min)
- You should see your dashboard
- Check the header shows your name
- Look at quick stats cards

### 4. View Licenses (1 min)
- Click "My Licenses" from dashboard
- Should show "No licenses issued yet" or list of licenses
- Check loading spinner appeared briefly

### 5. View Applications (optional)
- Click "My Applications"
- Should show application list or empty state

## 🔍 Verify Everything Works

Open DevTools (F12) and check:

1. **Console Tab** - Should be clean (no red errors)
2. **Network Tab**:
   - Click "My Licenses"
   - Should see request to `localhost:8000/api/licenses/`
   - Response status should be 200 or 401 (if not authenticated properly)
3. **Application Tab** - Local Storage:
   - Look for `clms_tokens` - should contain JWT token
   - Look for `clms_user` - should contain user object

## 📋 Checklist for Full System

```
Backend
  [ ] Python virtual environment created
  [ ] Requirements installed
  [ ] Migrations run successfully
  [ ] Django server running on port 8000
  [ ] No errors in server terminal

Frontend
  [ ] Node modules installed
  [ ] Next.js dev server running on port 3000
  [ ] Can access http://localhost:3000 in browser
  [ ] No errors in browser console

Integration
  [ ] Can register new user
  [ ] Can login with credentials
  [ ] Dashboard loads after login
  [ ] Licenses page loads and fetches data
  [ ] Applications page loads and fetches data
  [ ] Network requests go to localhost:8000
  [ ] Tokens stored in localStorage
  [ ] User can logout
```

## 🐛 If Something Breaks

### Issue: "Cannot connect to backend"
```bash
# Check backend is running
curl http://localhost:8000/api/users/
# Should return 401 Unauthorized (that's correct)

# If connection refused, backend is down
# Check backend terminal for errors
```

### Issue: "CORS error" in browser
```python
# Add to backend/config/settings.py if not there:
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
]
```

### Issue: "Page keeps loading"
1. Open DevTools (F12)
2. Check Network tab for failed requests
3. Check Console tab for JavaScript errors
4. Verify backend URL: `NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000`

### Issue: "Login doesn't work"
1. Check Django user exists: `python manage.py shell`
   ```python
   from django.contrib.auth import get_user_model
   User = get_user_model()
   User.objects.filter(email='test@example.com').exists()
   ```
2. Check tokens in localStorage (DevTools > Application > Local Storage)
3. Try registering a new user if login fails

## 🎯 Next Steps

After verifying everything works:

1. **Explore Features**:
   - Try creating an application
   - Upload documents
   - View application status changes

2. **Test Admin Panel** (if you have admin user):
   - Go to `http://localhost:3000/admin`
   - Review applications
   - Approve/reject applications

3. **Test Multi-User**:
   - Open incognito window
   - Register different user
   - Verify users see only their own data

4. **Check API Directly**:
   - Open terminal
   - `curl -H "Authorization: Bearer <token>" http://localhost:8000/api/licenses/`
   - Verify API responds with data

## 📚 Documentation References

- **Full Integration Guide**: See `SYSTEM_INTEGRATION_SUMMARY.md`
- **Testing Guide**: See `INTEGRATION_TEST_GUIDE.md`
- **Troubleshooting**: See `FULLSTACK_INTEGRATION_CHECKLIST.md`

## 🔑 Key Files

Frontend:
- `/lib/config/django-api.ts` - API configuration
- `/lib/api/django-client.ts` - API client functions
- `/lib/auth/auth-context.tsx` - Authentication context

Backend:
- `/backend/config/settings.py` - Django settings
- `/backend/config/urls.py` - URL routing
- `/backend/apps/*/views.py` - API endpoints

## ⚡ Performance Notes

- First load may take a few seconds
- License/Application pages show spinner while loading
- All requests require valid JWT token (except login/register)

## 🆘 Getting Help

1. Check browser console for errors (F12)
2. Check Django terminal for stack traces
3. Verify all environment variables are set
4. Run migrations if database errors occur
5. Clear browser cache and try again

---

**Ready to test?** Start with Step 1 above! 🚀
