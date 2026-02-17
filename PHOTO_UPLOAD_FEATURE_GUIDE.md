# Photo Upload Feature Guide

## Overview

The Construction License Management System now includes a comprehensive photo upload feature that allows users to upload profile photos during registration and license application processes. This guide covers the implementation, usage, and integration details.

## Features Implemented

### 1. User Profile Photo Upload
- **Location**: User dashboard → Profile Settings (`/dashboard/profile`)
- **Functionality**: Upload, preview, change, and delete profile photos
- **Access**: Via user menu dropdown (top-right corner next to user avatar)
- **File Support**: PNG, JPG, GIF
- **Max Size**: 5MB (configurable)

### 2. License Application Photo Upload
Photos are now required in the first step of all license applications:

#### Contractor License
- **Step**: Step 1 - Basic Information
- **Label**: Profile Photo
- **Purpose**: Applicant identification
- **Requirement**: Mandatory

#### Professional License
- **Step**: Step 1 - Personal Information
- **Label**: Professional Photo
- **Purpose**: Professional credentials identification
- **Requirement**: Mandatory

#### Import/Export Permit
- **Step**: Step 1 - Company Information
- **Label**: Company Representative Photo
- **Purpose**: Company representative identification
- **Requirement**: Mandatory

#### Partnership Registration
- **Step**: Step 1 - Basic Information
- **Label**: Lead Representative Photo
- **Purpose**: Partnership lead identification
- **Requirement**: Mandatory

### 3. Components Created

#### PhotoUpload Component
**Location**: `/components/photo-upload.tsx`

A reusable React component for photo uploads across the application.

**Props**:
```typescript
interface PhotoUploadProps {
  onPhotoUpload: (photoData: string, fileName: string) => void
  label?: string
  required?: boolean
  maxSizeMB?: number
  photoUrl?: string
}
```

**Features**:
- Drag-and-drop interface
- File type validation (image only)
- File size validation
- Image preview with thumbnail
- Remove/change photo capability
- Error and success messages
- Loading states

**Usage**:
```tsx
<PhotoUpload
  label="Profile Photo"
  required={true}
  onPhotoUpload={handlePhotoUpload}
  photoUrl={existingPhotoUrl}
/>
```

#### UserMenu Component
**Location**: `/components/user-menu.tsx`

Dropdown menu for authenticated users with profile and logout options.

**Features**:
- User avatar with initials fallback
- Quick access to Profile Settings
- Account Settings link
- Logout functionality
- User info display (name and email)

**Usage**:
```tsx
<UserMenu />
```

### 4. Data Flow

#### Profile Photo Upload Flow
1. User navigates to `/dashboard/profile`
2. User clicks upload area or selects file
3. File is validated (type and size)
4. Image preview is displayed
5. Photo is converted to base64 string
6. Sent to backend API: `POST /api/user/profile-photo`
7. Backend stores photo and returns URL
8. Frontend updates user state with new photo URL
9. User menu shows updated avatar

#### License Application Photo Flow
1. User starts license application
2. In Step 1, photo upload field appears
3. User uploads photo (converted to base64)
4. Photo is stored in form data: `data.photo`
5. On form submission, photo is included in application payload
6. Backend processes and stores photo with application
7. Photo is attached to created license record

### 5. Backend Integration Points

#### User Profile Photo Endpoint
- **Route**: `POST /api/user/profile-photo`
- **Request**: FormData with file
- **Response**:
```json
{
  "photoUrl": "string",
  "fileName": "string",
  "uploadedAt": "timestamp"
}
```

#### License Creation with Photo
When creating a new license, include photo data:

```json
{
  "applicantName": "string",
  "email": "string",
  "phone": "string",
  "photo": "base64_string",
  "photoFileName": "string",
  // ... other license fields
}
```

#### User Registration with Photo
Users can upload profile photo during registration:

```json
{
  "email": "string",
  "username": "string",
  "password": "string",
  "first_name": "string",
  "phone": "string",
  "profilePhoto": "base64_string"
}
```

### 6. File Structure

```
/components/
├── photo-upload.tsx          # Photo upload component
├── user-menu.tsx             # User menu dropdown
└── ui/
    ├── dropdown-menu.tsx
    └── avatar.tsx

/app/
├── dashboard/
│   ├── profile/
│   │   └── page.tsx          # Profile page with photo upload
│   └── page.tsx              # Dashboard with UserMenu
├── licenses/
│   ├── contractor/
│   │   └── step1-basic-info.tsx
│   ├── professional/
│   │   └── step1-personal.tsx
│   ├── import-export/
│   │   └── step1-company.tsx
│   └── partnerships/
│       └── step1-basic-info.tsx

/lib/
└── auth/
    └── auth-context.tsx      # Updated with profilePhoto field
```

### 7. Data Storage

#### Client-Side
- Profile photo stored in localStorage as part of user object
- Form data stored in component state as base64 string
- No temporary file storage needed

#### Server-Side (Django Backend)
- Create PhotoUpload model:
```python
class PhotoUpload(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    photo = models.ImageField(upload_to='photos/')
    uploadedAt = models.DateTimeField(auto_now_add=True)
    fileSize = models.IntegerField()
```

- Link to License model:
```python
class License(models.Model):
    photo = models.ForeignKey(PhotoUpload, on_delete=models.SET_NULL, null=True)
    # ... other fields
```

### 8. Security Considerations

✅ **Implemented**:
- File type validation (client-side)
- File size limits (5MB max)
- Base64 encoding for safe transmission
- User authentication required for upload

⚠️ **Backend Implementation Required**:
- File type validation (server-side)
- Virus scanning for uploaded files
- Secure file storage (not in public directory)
- Access control (users can only access their own photos)
- MIME type verification
- Image dimension validation

### 9. Testing Checklist

- [ ] Profile photo upload works
- [ ] Photo preview displays correctly
- [ ] Photo can be changed
- [ ] Photo can be deleted
- [ ] File validation works (type)
- [ ] File size validation works
- [ ] Error messages display
- [ ] Success messages display
- [ ] Photo persists after page reload
- [ ] License forms show photo upload
- [ ] Photo included in application submission
- [ ] User menu shows avatar

### 10. API Response Examples

#### Successful Photo Upload
```json
{
  "success": true,
  "photoUrl": "/media/photos/user_123_abc123.jpg",
  "fileName": "profile.jpg",
  "fileSize": 102400,
  "uploadedAt": "2024-01-28T10:30:00Z"
}
```

#### Failed Photo Upload
```json
{
  "success": false,
  "error": "File size exceeds 5MB limit",
  "code": "FILE_SIZE_EXCEEDED"
}
```

### 11. Customization Options

#### Change Max File Size
In PhotoUpload component:
```tsx
<PhotoUpload
  maxSizeMB={10}  // Change from 5 to 10
  onPhotoUpload={handlePhotoUpload}
/>
```

#### Change Accepted File Types
In PhotoUpload component, modify input:
```tsx
<input
  accept="image/png,image/jpeg"  // Limit to PNG and JPEG
/>
```

#### Add to Additional Forms
Simply import and use PhotoUpload:
```tsx
import { PhotoUpload } from '@/components/photo-upload'

<PhotoUpload
  label="Document Photo"
  onPhotoUpload={handlePhotoUpload}
/>
```

### 12. Troubleshooting

**Issue**: Photo not appearing in user menu
- **Solution**: Ensure localStorage is updated with profilePhoto field

**Issue**: File upload fails silently
- **Solution**: Check browser console for errors, verify CORS settings

**Issue**: Large files cause slowness
- **Solution**: Implement client-side image compression before upload

**Issue**: Photos not persisting
- **Solution**: Verify backend endpoint is properly storing photos

### 13. Future Enhancements

- [ ] Image cropping tool
- [ ] Multiple photo uploads
- [ ] Photo gallery in license details
- [ ] Automatic image compression
- [ ] Photo verification (liveness detection)
- [ ] PDF with embedded photos
- [ ] Photo history/audit trail
- [ ] Bulk photo download

### 14. Performance Notes

- Base64 encoding increases payload size by ~33%
- Consider compression before upload for large batches
- Local image preview prevents unnecessary server calls
- Lazy loading recommended for license photo galleries
