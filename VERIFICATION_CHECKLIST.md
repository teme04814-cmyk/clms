# Django Integration Verification Checklist

Complete these steps to verify the Django integration is working correctly.

## 1. Environment Setup ✓

- [ ] Create `.env.local` file in root directory
- [ ] Add `NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000`
- [ ] Verify `.env` exists in `backend/` directory with DB credentials

## 2. Django Backend Setup ✓

### Database
- [ ] PostgreSQL installed and running
- [ ] Database created: `construction_license`
- [ ] Database user: `postgres` (or configured correctly)

### Django
- [ ] Virtual environment created: `backend/venv`
- [ ] Dependencies installed: `pip install -r requirements.txt`
- [ ] Migrations run: `python manage.py migrate`
- [ ] Superuser created: `python manage.py createsuperuser`
- [ ] Django server starts: `python manage.py runserver`
- [ ] Django runs on `http://localhost:8000`

### Check in Browser
- [ ] Visit `http://localhost:8000/` (should show API page)
- [ ] Visit `http://localhost:8000/admin` (should show login)
- [ ] Login to admin with superuser credentials

## 3. Next.js Frontend Setup ✓

- [ ] Dependencies installed: `npm install`
- [ ] Development server starts: `npm run dev`
- [ ] Frontend runs on `http://localhost:3000`
- [ ] No CORS errors in browser console

## 4. Authentication Flow ✓

### Register
- [ ] Navigate to `http://localhost:3000/register`
- [ ] Fill registration form
- [ ] Submit form
- [ ] Should redirect to dashboard after ~1-2 seconds
- [ ] Check browser console - should see success logs
- [ ] Verify user created in Django admin

### Login
- [ ] Navigate to `http://localhost:3000/login`
- [ ] Enter registered email and password
- [ ] Submit form
- [ ] Should redirect to dashboard
- [ ] Check localStorage - should have `clms_tokens` and `clms_user`

### Profile
- [ ] Go to `/dashboard/profile`
- [ ] Check user info displays correctly
- [ ] Try uploading a profile photo
- [ ] Should save successfully

## 5. License Applications ✓

### Contractor License
- [ ] Go to `/dashboard/contractor-license/apply`
- [ ] Fill all steps (Step 1-4)
- [ ] Upload required documents
- [ ] Submit application
- [ ] Should redirect to applications page
- [ ] Check Django admin - application should exist
- [ ] Approve application in admin
- [ ] Check dashboard - license should appear

### Professional License
- [ ] Go to `/dashboard/professional-license/apply`
- [ ] Fill all steps (Step 1-5)
- [ ] Upload photo in Step 4
- [ ] Submit application
- [ ] Verify in Django admin

### Import/Export License
- [ ] Go to `/dashboard/import-export/apply`
- [ ] Fill all steps (Step 1-5)
- [ ] Upload documents
- [ ] Submit application
- [ ] Verify in Django admin

## 6. Admin Functions ✓

### Applications Review
- [ ] Go to `/admin` (Django admin panel)
- [ ] Navigate to Applications
- [ ] Click on an application
- [ ] Should see "Approve" and "Reject" buttons
- [ ] Approve an application
- [ ] Check if License was created automatically
- [ ] Verify license appears in user's dashboard

### User Management
- [ ] Go to `/admin` → Users
- [ ] View all users
- [ ] Edit user information
- [ ] Change user role (if implemented)

### Licenses
- [ ] Go to `/admin` → Licenses
- [ ] View all generated licenses
- [ ] Check QR code data is present
- [ ] Verify license dates

## 7. API Endpoints ✓

### Test with cURL or Postman

**Get Token**
\`\`\`bash
curl -X POST http://localhost:8000/api/users/token/ \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email.com","password":"yourpassword"}'
\`\`\`
- [ ] Returns `access` and `refresh` tokens

**Get Current User**
\`\`\`bash
curl -X GET http://localhost:8000/api/users/me/ \
  -H "Authorization: Bearer {YOUR_TOKEN}"
\`\`\`
- [ ] Returns user data

**List Applications**
\`\`\`bash
curl -X GET http://localhost:8000/api/applications/ \
  -H "Authorization: Bearer {YOUR_TOKEN}"
\`\`\`
- [ ] Returns list of applications

**Create Application**
\`\`\`bash
curl -X POST http://localhost:8000/api/applications/ \
  -H "Authorization: Bearer {YOUR_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "application_type":"contractor",
    "company_name":"Test Company",
    "applicant_name":"Test User",
    "email":"test@example.com",
    "phone":"+1234567890"
  }'
\`\`\`
- [ ] Creates new application

## 8. Database Verification ✓

### PostgreSQL Console
\`\`\`bash
psql -U postgres -d construction_license
\`\`\`

- [ ] Table `users_customuser` exists with user records
- [ ] Table `applications_application` exists with application records
- [ ] Table `licenses_license` exists with generated licenses
- [ ] Table `documents_document` exists with uploaded files

## 9. File Uploads ✓

### Document Upload
- [ ] Go to any application form with documents step
- [ ] Upload a PDF or image file
- [ ] Should show success message
- [ ] Check `backend/media/` directory - file should exist
- [ ] Check Django admin - document should be recorded

### Profile Photo
- [ ] Go to `/dashboard/profile`
- [ ] Upload a photo
- [ ] Should display photo immediately
- [ ] Check `backend/media/` - file should exist

## 10. Error Handling ✓

### Network Errors
- [ ] Stop Django backend
- [ ] Try to login on frontend
- [ ] Should show error message
- [ ] Restart Django
- [ ] Login should work again

### Validation Errors
- [ ] Try to register with weak password (< 8 chars)
- [ ] Should show error: "Password must be at least 8 characters"
- [ ] Try to register with mismatched passwords
- [ ] Should show error: "Passwords do not match"

## 11. Performance ✓

- [ ] Login completes in < 2 seconds
- [ ] Application submission completes in < 3 seconds
- [ ] File uploads complete without timeout
- [ ] Dashboard loads smoothly
- [ ] No excessive console errors or warnings

## 12. Security ✓

- [ ] Passwords not visible in network requests
- [ ] JWT tokens used for authentication
- [ ] Tokens refresh automatically when expired
- [ ] Users can only see their own applications
- [ ] Users cannot access other users' data
- [ ] Admin functions require proper permissions

## 13. Docker Setup (Optional) ✓

- [ ] Docker Desktop installed
- [ ] Run `docker-compose up --build`
- [ ] Wait for all services to start
- [ ] Visit `http://localhost:3000` (frontend)
- [ ] Visit `http://localhost:8000` (backend)
- [ ] Visit `http://localhost:8000/admin` (admin)
- [ ] All services working correctly

## 14. Documentation ✓

- [ ] Read `INTEGRATION_SUMMARY.md`
- [ ] Read `DJANGO_INTEGRATION_GUIDE.md`
- [ ] Read `backend/README.md`
- [ ] Understand API endpoints
- [ ] Know how to debug issues

## Common Issues & Solutions

### CORS Error in Console
**Issue:** `Access to XMLHttpRequest blocked by CORS policy`
**Solution:**
1. Check `NEXT_PUBLIC_DJANGO_API_URL` is correct
2. Verify Django `CORS_ALLOWED_ORIGINS` in `settings.py`
3. Restart Django server
4. Clear browser cache

### Login Not Working
**Issue:** Login form shows error
**Solution:**
1. Verify Django is running: `http://localhost:8000`
2. Check PostgreSQL is running
3. Verify user exists in Django admin
4. Check password is correct

### Database Not Found
**Issue:** `could not connect to database`
**Solution:**
1. Start PostgreSQL: `sudo systemctl start postgresql`
2. Create database: `createdb construction_license`
3. Run migrations: `python manage.py migrate`
4. Restart Django

### File Upload Failed
**Issue:** Upload error or file not saved
**Solution:**
1. Check `backend/media/` directory exists
2. Verify permissions: `chmod 755 backend/media/`
3. Check file size not too large
4. Verify `MEDIA_URL` and `MEDIA_ROOT` in settings.py

## Final Verification

After completing all steps above:

- [ ] System is fully functional
- [ ] All features working as expected
- [ ] No critical errors in console
- [ ] Ready for further development or deployment
- [ ] Documentation reviewed and understood

## Next Steps

1. **Customize** - Add business logic specific to your needs
2. **Extend** - Add new license types or features
3. **Deploy** - Deploy to production server
4. **Monitor** - Set up logging and monitoring
5. **Scale** - Optimize for production load

---

**Congratulations! Your Django-integrated system is verified and ready to go!** 🎉
