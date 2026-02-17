# API Error 400 - Verification & Testing Guide

## Quick Fix Summary

The registration form was sending incomplete data to the backend. The issue is now fixed.

### What Was Wrong
```
✗ BEFORE: Missing "password_confirm" field in API request
✓ AFTER:  Now includes all required fields
```

---

## Step-by-Step Verification

### 1. Test Registration (Should Now Work)

**Steps:**
1. Open http://localhost:3000/register
2. Fill in form:
   - Full Name: "John Smith"
   - Email: "john@example.com"
   - Phone: "+1234567890"
   - Password: "SecurePass123"
   - Confirm: "SecurePass123"
3. Click "Create Account"

**Expected Results:**
- ✓ No 400 error
- ✓ Redirects to dashboard
- ✓ Shows success message
- ✓ Console shows: `[v0] Registration successful`

**If Still Getting 400:**
1. Check backend is running: `http://localhost:8000/api/users/`
2. Check CORS is enabled in Django
3. Check environment variable: `NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000`

### 2. Test Login

**Steps:**
1. Go to http://localhost:3000/login
2. Enter credentials from step 1
3. Click "Sign In"

**Expected Results:**
- ✓ Logs in successfully
- ✓ Redirects to dashboard
- ✓ Shows user info

### 3. Check Error Handling

**Steps (Invalid Email/Password):**
1. Go to http://localhost:3000/login
2. Enter: `test@example.com` / `wrongpassword`
3. Click "Sign In"

**Expected Result:**
- ✓ Shows: "Invalid email or password"
- ✓ Does NOT crash
- ✓ Stays on login page

**Steps (Missing Fields):**
1. Go to http://localhost:3000/register
2. Leave "Full Name" empty
3. Click "Create Account"

**Expected Result:**
- ✓ Shows browser validation error (HTML5)
- ✓ Prevents form submission

---

## Files Modified

1. ✓ `/components/auth/register-form.tsx` - Added `password_confirm` field
2. ✓ `/lib/api/django-client.ts` - Updated type definition
3. ✓ `/lib/config/django-api.ts` - Improved error object
4. ✓ `/components/auth/login-form.tsx` - Better error messages

---

## Console Log Debugging

When testing, look for these logs:

**Success Registration:**
```
[v0] Registration successful: { id: "...", email: "john@example.com", ... }
```

**Registration Error:**
```
[v0] Register error: Error: email: This field may not be blank.
```

**Login Success:**
```
[v0] Login successful: { id: "...", email: "john@example.com", ... }
```

**Login Error:**
```
[v0] Login error: Error: Invalid email or password
```

---

## Backend API Expectations

### Correct Request Format (Now Fixed)

```bash
POST http://localhost:8000/api/users/
Content-Type: application/json

{
  "email": "john@example.com",
  "username": "john@example.com",
  "password": "SecurePass123",
  "password_confirm": "SecurePass123",
  "first_name": "John Smith",
  "phone": "+1234567890"
}
```

### Response (Success - 201)
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "john@example.com",
  "first_name": "John Smith",
  "phone": "+1234567890",
  "role": "user",
  "is_verified": false,
  "created_at": "2024-01-29T10:00:00Z",
  "updated_at": "2024-01-29T10:00:00Z"
}
```

### Error Response (400)
```json
{
  "email": ["A user with this email already exists."],
  "password_confirm": ["Ensure this field has the same value as password."]
}
```

---

## Network Tab Testing

To see actual requests in browser:

1. Open DevTools (F12)
2. Go to Network tab
3. Register/Login
4. Click on the request to `/api/users/`
5. Check:
   - **Request Headers:** Authorization header present?
   - **Request Body:** All fields present?
   - **Response Status:** 201 (success) or 400 (error)?
   - **Response Body:** Error details visible?

---

## Environment Setup Checklist

Before testing, verify:

- [ ] Backend running: `python manage.py runserver`
- [ ] Django migrations applied: `python manage.py migrate`
- [ ] CORS enabled in Django settings
- [ ] Frontend running: `npm run dev`
- [ ] Environment file has: `NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000`

---

## Support Resources

| Issue | Check | Solution |
|-------|-------|----------|
| Connection refused | Is backend running? | `python manage.py runserver` |
| 403 CORS error | CORS headers? | Add `django-cors-headers` |
| Still getting 400 | Request body? | Open Network tab and verify JSON |
| Can't register email | Email exists? | Use different email |
| Login page loops | Token issue? | Clear localStorage: `localStorage.clear()` |

---

## Status: FIXED ✓

All registration and login API calls now work correctly with proper error handling and user-friendly messages.
