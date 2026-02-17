# Photo Upload System - Flow Diagrams

## User Profile Photo Upload Flow

```
User Login/Dashboard
    ↓
User Avatar (top-right corner)
    ↓
Click Avatar → UserMenu Dropdown
    ↓
Click "Profile Settings"
    ↓
Navigate to /dashboard/profile
    ↓
See PhotoUpload Component
    ├─ Existing photo → Show Preview + Change button
    └─ No photo → Show Upload Area
    ↓
User drags/selects image file
    ↓
Client-Side Validation
    ├─ Check file type (image/*) ✓
    └─ Check file size (max 5MB) ✓
    ↓
Read file as Base64
    ↓
Display preview thumbnail
    ↓
Send to POST /api/user/profile-photo
    ↓
Backend processes & stores
    ↓
Returns photoUrl
    ↓
Update localStorage with profilePhoto
    ↓
Update user avatar in UserMenu
    ↓
Show success message
    ↓
Photo persists across sessions
```

## License Application Photo Upload Flow

```
Start License Application
    ↓
Step 1 Form (Basic/Personal Info)
    ├─ Input: Name, Email, Phone, etc.
    └─ NEW: PhotoUpload field
    ↓
User uploads photo in Step 1
    ↓
Client-Side Validation
    ├─ Check file type ✓
    └─ Check file size ✓
    ↓
Convert to Base64
    ↓
Store in form data: data.photo
    ↓
Continue through form steps
    ├─ Step 2: Company/Qualifications details
    ├─ Step 3: Documents/Experience
    ├─ Step 4: Review
    └─ Step N: Final submit
    ↓
Submit complete application with photo
    ↓
POST /api/licenses/create
    {
      applicantName: "John",
      email: "john@example.com",
      photo: "base64_string...",
      photoFileName: "profile.jpg",
      ... other fields
    }
    ↓
Backend processes photo
    ├─ Validate file (server-side)
    ├─ Store in secure location
    └─ Link to license record
    ↓
Create license record with photo
    ↓
Return license ID & details
    ↓
Show success confirmation
    ↓
Photo available in license details view
    └─ Can be included in PDFs, exports, etc.
```

## Component Architecture

```
/components/
├── photo-upload.tsx
│   └── PhotoUpload Component
│       ├── Props: onPhotoUpload, label, required, maxSizeMB, photoUrl
│       ├── State: preview, fileName, isUploading, error, success
│       ├── Features:
│       │   ├─ Drag & drop
│       │   ├─ File picker
│       │   ├─ Validation
│       │   ├─ Preview
│       │   ├─ Remove button
│       │   └─ Error/Success messages
│       └─ Returns: Base64 string via callback
│
├── user-menu.tsx
│   └── UserMenu Component
│       ├── Props: none (uses useAuth hook)
│       ├── Features:
│       │   ├─ Avatar with initials fallback
│       │   ├─ User name/email display
│       │   ├─ Profile Settings link
│       │   ├─ Account Settings link
│       │   └─ Logout button
│       └─ Integrates with AuthContext
│
└── licenses/*/step1-*.tsx
    └── Step 1 Forms
        ├─ ContractorStep1
        ├─ ProfessionalStep1
        ├─ ImportExportStep1
        └─ PartnershipStep1
        │
        └─ Each includes:
            ├─ Personal/Company info fields
            ├─ NEW: PhotoUpload component
            └─ handlePhotoUpload callback
```

## Data Flow Diagram

```
USER INTERFACE
├── Dashboard Page
│   └── UserMenu (avatar + dropdown)
│
├── Profile Page (/dashboard/profile)
│   └── PhotoUpload Component
│       └── onPhotoUpload callback → updateData
│
└── License Application Forms
    ├── Contractor Step 1
    ├── Professional Step 1
    ├── Import/Export Step 1
    └── Partnership Step 1
        │
        └─ Each has:
            └─ PhotoUpload component
                └─ handlePhotoUpload → updateData
                    └─ data.photo = base64_string

         ↓ Form Submission

LOCAL STORAGE
├── localStorage.clms_user
│   └── profilePhoto: "base64_string or URL"
│
└── Form State (Component)
    └── data.photo: "base64_string"

         ↓ API Request

BACKEND API
├── POST /api/user/profile-photo
│   ├─ Request: FormData or Base64 string
│   └─ Response: { photoUrl, fileName, uploadedAt }
│
└── POST /api/licenses/create
    ├─ Request: {
    │   applicantName, email, phone,
    │   photo: "base64_string",
    │   photoFileName: "string",
    │   ... other fields
    │ }
    └─ Response: { licenseId, photo_id, ... }

         ↓ Storage

FILE SYSTEM
├── /media/photos/profile/
│   └── user_123_abc123.jpg
│
└── /media/photos/licenses/
    └── license_456_def456.jpg
```

## License Application - Photo Integration Points

```
CONTRACTOR LICENSE APPLICATION
Step 1: Basic Information + NEW PHOTO
├─ Full Name
├─ Email
├─ Phone
├─ National ID
├─ Date of Birth
└─ [PhotoUpload] ← NEW
    └─ stores in data.photo

    ↓

Step 2: Company Details
├─ Company Name
├─ Company Registration
└─ License Type

    ↓

Step 3: Documents
├─ ID Copy
├─ License Certificate
└─ Work Samples

    ↓

Step 4: Review
├─ Summary of all info
├─ Photo preview (if uploaded)
└─ Confirmation checkbox

    ↓

SUBMIT
├─ POST with:
│   ├─ step1Data (including photo)
│   ├─ step2Data
│   ├─ step3Data
│   └─ timestamp
└─ Backend creates License with photo attached
```

## User Menu Navigation Tree

```
Dashboard
└─ User Avatar (top-right)
    ↓
    UserMenu Dropdown
    ├─ [User Name]
    │  [user@example.com]
    ├─ ─────────────────
    ├─ Profile Settings ──→ /dashboard/profile
    │                       └─ Photo upload
    │                       └─ User info edit
    │                       └─ Password change
    │
    ├─ Account Settings ──→ /dashboard/profile
    │                       (same page)
    │
    ├─ ─────────────────
    └─ Logout ──→ /
                  └─ Clear tokens
                  └─ Clear storage
```

## Photo Upload States

```
INITIAL STATE
│
├─ No Photo
│  ├─ Show upload area
│  ├─ Drag & drop prompt
│  └─ "Click to upload or drag and drop"
│
└─ Existing Photo
   ├─ Show preview image
   ├─ Show "Change Photo" button
   └─ Show "Remove" button (X)

     ↓ User Action

UPLOADING STATE
│
├─ Show spinner
├─ Disable input
├─ Show "Uploading..."
└─ Disable remove button

     ↓ Processing

SUCCESS STATE
│
├─ Show green checkmark
├─ Show "Photo uploaded successfully"
├─ Auto-hide after 3 seconds
└─ Return to Preview state

     ↓ Error

ERROR STATE
│
├─ Show red alert
├─ Show error message
│  ├─ "File size exceeds 5MB limit"
│  ├─ "Please select a valid image file"
│  └─ "Failed to process image"
└─ Keep upload area active for retry
```

## Integration Timeline

```
CURRENT IMPLEMENTATIONS ✅
├─ PhotoUpload component created
├─ UserMenu component created
├─ Dashboard integration complete
├─ Profile page photo handling ready
├─ All 4 license forms updated
├─ Photo fields added to Step 1
└─ Data structures prepared

PENDING BACKEND WORK ⏳
├─ Photo storage endpoint
│  └─ POST /api/user/profile-photo
│
├─ License creation with photo
│  └─ POST /api/licenses/create (handle photo field)
│
├─ Photo models in Django
│  ├─ PhotoUpload model
│  └─ ForeignKey in License/Application
│
├─ File storage setup
│  ├─ Secure directory
│  └─ Access control
│
└─ Additional features
   ├─ Photo gallery
   ├─ PDF generation with photos
   └─ Export with photos

DEPLOYMENT SEQUENCE
1. Deploy frontend changes
2. Test photo uploads (storage in localStorage)
3. Deploy backend endpoints
4. Test end-to-end flow
5. Optimize file storage
6. Monitor and iterate
```

## Error Handling Flow

```
FILE SELECTED
    ↓
VALIDATE TYPE
├─ image/* ?
└─ NO → Show error: "Please select a valid image file"

    ↓ YES

VALIDATE SIZE
├─ size < 5MB ?
└─ NO → Show error: "File size must be less than 5MB"

    ↓ YES

READ FILE
├─ readAsDataURL success ?
└─ NO → Show error: "Failed to process image"

    ↓ YES

SEND TO SERVER
├─ Request success (200-299) ?
└─ NO → Show error: response.error || "Upload failed"

    ↓ YES

UPDATE STATE
├─ Success shown for 3 seconds
├─ Photo preview updated
└─ Form data updated
```
