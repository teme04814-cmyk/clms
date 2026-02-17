# Backend Photo Upload Deployment Checklist

## Pre-Deployment

### Code Review
- [ ] Review all model changes in `models.py` files
- [ ] Verify serializers include photo fields
- [ ] Check view actions for photo uploads
- [ ] Validate migration files are present
- [ ] Test migration rollback procedure

### Database Backup
- [ ] Create backup of production database
- [ ] Store backup in safe location
- [ ] Verify backup integrity
- [ ] Document backup location and procedure

### Dependencies
- [ ] Verify Pillow is in requirements.txt
- [ ] Check all dependencies are installed: `pip install -r requirements.txt`
- [ ] Verify Django version is 4.2.7+
- [ ] Check DRF version is 3.14.0+

### Configuration
- [ ] Verify `MEDIA_URL = '/media/'` in settings
- [ ] Verify `MEDIA_ROOT = BASE_DIR / 'media'` in settings
- [ ] Check media URL is included in `urls.py`
- [ ] Confirm DEBUG mode for media serving (if applicable)
- [ ] Set appropriate file size limits in web server

### File System
- [ ] Create media directory structure
- [ ] Set correct permissions (755) on media directories
- [ ] Verify write access to media folders
- [ ] Configure SELinux if applicable (Ubuntu/CentOS)

## Deployment Steps

### 1. Stop Running Services
```bash
[ ] Stop gunicorn/Django server
[ ] Stop nginx/Apache (if applicable)
[ ] Verify services are stopped
```

### 2. Pull Latest Code
```bash
[ ] Pull latest changes from repository
[ ] Verify migrations are present
[ ] Check all files are updated
```

### 3. Install Dependencies
```bash
[ ] cd backend
[ ] pip install -r requirements.txt
[ ] Verify Pillow installed: pip show pillow
```

### 4. Run Migrations
```bash
[ ] python manage.py makemigrations
[ ] python manage.py migrate users
[ ] python manage.py migrate licenses
[ ] python manage.py migrate applications
[ ] Verify no migration errors
[ ] Check database for new columns:
    psql -U postgres -d construction_license -c "\\d+ users_customuser;"
```

### 5. Test API Endpoints
```bash
[ ] Start Django development server
[ ] Test user profile photo upload
[ ] Test license photo upload
[ ] Test application photo upload
[ ] Verify photos are accessible via URL
[ ] Check photo URLs are absolute
```

### 6. Collect Static Files (if applicable)
```bash
[ ] python manage.py collectstatic --noinput
[ ] Verify static files collected
```

### 7. Restart Services
```bash
[ ] Start gunicorn/Django server
[ ] Start nginx/Apache
[ ] Verify services are running: systemctl status gunicorn
[ ] Check logs for errors: tail -f /var/log/gunicorn.log
```

### 8. Verify Deployment
```bash
[ ] Test all photo upload endpoints
[ ] Verify photos are persisted
[ ] Check database for photo references
[ ] Test photo downloads/retrieval
[ ] Verify permissions are correct
```

## Post-Deployment

### Testing
- [ ] Run full test suite: `python manage.py test`
- [ ] Test each license type photo upload
- [ ] Test photo with different formats (JPEG, PNG, GIF, WebP)
- [ ] Test file size validation (upload >5MB file)
- [ ] Test permission validation (user access other user's photos)

### Monitoring
- [ ] Monitor server logs for errors
- [ ] Check disk space usage
- [ ] Monitor API response times
- [ ] Track photo upload success rate
- [ ] Monitor database performance

### Security Verification
- [ ] Verify file validation is working
- [ ] Test permission boundaries
- [ ] Verify no unauthorized access
- [ ] Check for path traversal vulnerabilities
- [ ] Validate file type checking

### User Communication
- [ ] Notify users of new feature
- [ ] Provide documentation on photo uploads
- [ ] Update API documentation
- [ ] Announce feature in release notes

## Rollback Plan

### If Deployment Fails

```bash
# 1. Restore from backup
[ ] Stop services
[ ] psql -U postgres -d construction_license < backup_before_photo_update.sql

# 2. Revert code
[ ] git checkout <previous-commit>
[ ] cd backend

# 3. Rollback migrations
[ ] python manage.py migrate users 0001
[ ] python manage.py migrate licenses 0001
[ ] python manage.py migrate applications 0001

# 4. Restart services
[ ] Restart gunicorn/Django
[ ] Restart nginx/Apache
[ ] Verify system is operational
```

## Production Checklist

### Image Processing
- [ ] Configure image optimization (optional)
- [ ] Set up CDN if needed for large files
- [ ] Configure caching headers
- [ ] Set up image compression (optional)

### Storage
- [ ] Configure persistent storage
- [ ] Set up automated backups for media files
- [ ] Configure cleanup policy for old files
- [ ] Monitor storage usage

### Performance
- [ ] Set upload timeout appropriately
- [ ] Configure connection pool
- [ ] Set up caching for photo URLs
- [ ] Monitor upload performance

### Security - Production Only
- [ ] Set `DEBUG = False`
- [ ] Configure HTTPS for media serving
- [ ] Set up WAF rules for uploads
- [ ] Enable CORS restrictions
- [ ] Configure rate limiting for uploads

## Verification Commands

### Check Migrations
```bash
python manage.py showmigrations users
python manage.py showmigrations licenses
python manage.py showmigrations applications
```

### Check Database Schema
```bash
psql -U postgres -d construction_license
\d+ users_customuser
\d+ licenses_license
\d+ applications_application
```

### Test Upload Endpoint
```bash
curl -X POST \
  -H "Authorization: Bearer <TOKEN>" \
  -F "profile_photo=@test.jpg" \
  http://localhost:8000/api/users/upload_profile_photo/ | jq
```

### Check File System
```bash
ls -la backend/media/
find backend/media -type f | head -20
```

## Notes

- Migration files are in `/backend/*/migrations/`
- Photos are stored in `/backend/media/` directory
- URLs are served from `/media/` endpoint
- File validation: max 5MB, JPEG/PNG/GIF/WebP only
- Permissions: users can only upload to their own resources

## Contact

For deployment issues:
1. Check logs in `/var/log/gunicorn.log`
2. Review Django debug logs
3. Verify database connection
4. Check file system permissions
5. Review deployment checklist above
