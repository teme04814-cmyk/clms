# Quick Start Guide - Django Integration

## 60-Second Setup

### Step 1: Environment (10 seconds)
\`\`\`bash
echo 'NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000' > .env.local
\`\`\`

### Step 2: Start Backend (30 seconds)
\`\`\`bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser  # Fill in admin credentials
python manage.py runserver
\`\`\`

### Step 3: Start Frontend (20 seconds)
\`\`\`bash
# In a new terminal
npm install
npm run dev
\`\`\`

## Access Points

| Service | URL | Login |
|---------|-----|-------|
| Frontend | http://localhost:3000 | Email/Password from registration |
| Backend API | http://localhost:8000 | Via JWT token |
| Django Admin | http://localhost:8000/admin | Superuser credentials |

## Common Tasks

### 1. Register a New User
1. Go to `http://localhost:3000/register`
2. Fill in: Email, Password, Name, Phone, Role
3. Submit
4. Redirects to dashboard

### 2. Login
1. Go to `http://localhost:3000/login`
2. Enter email and password
3. Click Sign In

### 3. Apply for Contractor License
1. Go to `/dashboard/contractor-license/apply`
2. Fill out 4 steps:
   - Step 1: Basic Info (Name, ID, etc)
   - Step 2: Company Details
   - Step 3: Upload Documents
   - Step 4: Review & Submit
3. Submit application

### 4. Approve Application (Admin)
1. Go to `http://localhost:8000/admin`
2. Navigate to Applications
3. Click on an application
4. Click "Approve" button
5. License automatically created
6. User can now see license in dashboard

### 5. Upload Profile Photo
1. Go to `/dashboard/profile`
2. Click "Change Photo"
3. Select an image
4. Click "Upload"
5. Photo updates immediately

## Database Management

### Create Database
\`\`\`bash
createdb construction_license
\`\`\`

### Run Migrations
\`\`\`bash
python manage.py migrate
\`\`\`

### Check Data
\`\`\`bash
# In Django shell
python manage.py shell
>>> from django.contrib.auth import get_user_model
>>> User = get_user_model()
>>> User.objects.all()
\`\`\`

## Docker Quick Start (Recommended)

\`\`\`bash
# One-line everything
docker-compose up --build

# Then visit:
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# Admin: http://localhost:8000/admin
\`\`\`

## Troubleshooting

### "Connection refused" error
**Solution:** Make sure Django is running on port 8000
\`\`\`bash
python manage.py runserver
\`\`\`

### "CORS error" in console
**Solution:** Check `.env.local` has correct Django URL
\`\`\`bash
cat .env.local
\`\`\`

### "Database does not exist"
**Solution:** Create and migrate database
\`\`\`bash
createdb construction_license
python manage.py migrate
\`\`\`

### "No such table" error
**Solution:** Run migrations
\`\`\`bash
python manage.py migrate
\`\`\`

### "Superuser does not exist"
**Solution:** Create one
\`\`\`bash
python manage.py createsuperuser
\`\`\`

## File Structure

\`\`\`
├── frontend (Next.js)
│   ├── app/               # Pages
│   ├── components/        # React components
│   ├── lib/
│   │   ├── api/          # Django client functions
│   │   └── config/       # Django configuration
│   └── package.json
│
└── backend (Django)
    ├── apps/             # Django apps (users, licenses, etc)
    ├── config/           # Settings, URLs
    ├── manage.py
    └── requirements.txt
\`\`\`

## API Endpoints Cheat Sheet

\`\`\`bash
# Login
POST /api/users/token/
{
  "email": "user@example.com",
  "password": "password123"
}

# Get current user
GET /api/users/me/
Headers: Authorization: Bearer {token}

# Create application
POST /api/applications/
Headers: Authorization: Bearer {token}
Body: {...application data...}

# List my applications
GET /api/applications/
Headers: Authorization: Bearer {token}

# Get my licenses
GET /api/licenses/
Headers: Authorization: Bearer {token}

# Verify a license
GET /api/licenses/verify/?license_number=ABC123
\`\`\`

## Environment Variables

**Frontend** (`.env.local`)
\`\`\`
NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000
\`\`\`

**Backend** (`backend/.env`)
\`\`\`
DEBUG=True
SECRET_KEY=django-insecure-dev-key
DB_NAME=construction_license
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
\`\`\`

## Useful Commands

\`\`\`bash
# Django
python manage.py runserver              # Start Django
python manage.py migrate                # Apply migrations
python manage.py makemigrations         # Create migrations
python manage.py createsuperuser        # Create admin
python manage.py shell                  # Interactive shell
python manage.py test                   # Run tests

# Next.js
npm run dev                             # Development server
npm run build                           # Build for production
npm run lint                            # Run linter

# Database
psql -U postgres -d construction_license  # PostgreSQL console
\`\`\`

## Key Files to Know

| File | Purpose |
|------|---------|
| `lib/config/django-api.ts` | Django API configuration & URLs |
| `lib/api/django-client.ts` | API client functions (authApi, etc) |
| `components/auth/login-form.tsx` | Login form with Django integration |
| `components/auth/register-form.tsx` | Registration form |
| `backend/config/settings.py` | Django settings |
| `backend/config/urls.py` | Django URL routing |
| `backend/apps/*/models.py` | Database models |

## Features Working

✅ User registration & login
✅ License applications (Contractor, Professional, Import/Export)
✅ File uploads (documents & photos)
✅ License generation
✅ Admin approval workflow
✅ QR code generation
✅ User profiles
✅ Partnership management

## Next: Customization

1. **Add new license types:** Create new model in `backend/apps/licenses/`
2. **Custom fields:** Extend application models
3. **Workflows:** Add new statuses and transitions
4. **Notifications:** Send emails on approval/rejection
5. **Reports:** Generate PDF reports in Django
6. **Analytics:** Dashboard with statistics

## Support & Docs

- `INTEGRATION_SUMMARY.md` - Overview of changes
- `DJANGO_INTEGRATION_GUIDE.md` - Detailed guide
- `backend/README.md` - Backend documentation
- `VERIFICATION_CHECKLIST.md` - Verification steps
- Django docs: https://docs.djangoproject.com/
- Next.js docs: https://nextjs.org/docs

---

**You're all set! Start with:** `docker-compose up --build` 🚀
