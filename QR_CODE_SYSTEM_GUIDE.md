# QR Code System Guide

## Overview

The Construction License Management System now includes a complete fullstack QR code generation and scanning system. This enables:

- **License Verification**: QR codes embedded in license certificates
- **Quick Scanning**: Public verification through QR code scanning
- **Data Integrity**: QR codes link to official verification endpoints
- **PDF Integration**: QR codes included in downloadable certificates

## Architecture

### Frontend Components

#### 1. **QR Scanner Component** (`/components/qr-scanner.tsx`)
- Real-time camera access and QR detection
- Uses `jsQR` library for accurate QR code detection
- Fallback pattern detection for browsers without jsQR
- Real-time preview with animated scanning frame
- Error handling for camera permissions

```tsx
import { QRScanner } from "@/components/qr-scanner"

<QRScanner 
  onScan={(result: string) => {
    // Handle scanned QR code
  }}
  onClose={() => {
    // Close scanner
  }}
/>
```

#### 2. **QR Utilities** (`/lib/qr/qr-utils.ts`)
- QR code generation with customizable options
- Data URL creation for embedding in pages/PDFs
- Verification URL generation
- QR data parsing and validation
- Download and clipboard utilities

```tsx
import { 
  generateQRDataURL,
  createVerificationUrl,
  downloadQRCode 
} from "@/lib/qr/qr-utils"

// Generate QR code
const qrDataUrl = await generateQRDataURL(verificationUrl, {
  width: 300,
  errorCorrectionLevel: "H"
})

// Create verification link
const verificationUrl = createVerificationUrl(
  window.location.origin,
  licenseId
)
```

### Backend API Endpoints

#### 1. **Generate QR Code** (`POST /api/licenses/qr`)
Generate QR code data and metadata for a license.

**Request:**
```json
{
  "licenseId": "LIC-2024-001",
  "licenseNumber": "LIC-2024-001",
  "holderName": "John Smith",
  "verificationUrl": "https://example.com/verify?licenseId=..."
}
```

**Response:**
```json
{
  "success": true,
  "qrData": "{...}",
  "qrText": "https://example.com/verify?licenseId=...",
  "message": "QR code data generated successfully"
}
```

#### 2. **Verify License** (`GET /api/licenses/verify`)
Verify a license by number (used by QR scanner).

**Query Parameters:**
- `licenseNumber` (required): The license number to verify

**Response:**
```json
{
  "valid": true,
  "license": {
    "id": "LIC-2024-001",
    "licenseNumber": "LIC-2024-001",
    "holderName": "John Smith",
    "status": "active",
    ...
  }
}
```

### Frontend Pages

#### 1. **License Detail Page** (`/app/dashboard/licenses/[id]/page.tsx`)
- Displays license certificate with embedded QR code
- QR code automatically generated on page load
- Options to:
  - Download license as PDF (includes QR code)
  - Print certificate (QR code included)
  - Share verification link
  - Copy QR code to clipboard

#### 2. **Public Verification Page** (`/app/verify/page.tsx`)
- Public-facing license verification portal
- Two verification methods:
  1. **Manual Verification**: Enter license number to verify
  2. **QR Code Scanning**: Scan QR code with camera
- Displays verified license details
- Shows validity status and expiry information

## Data Flow

### QR Generation Flow

```
License Created
    ↓
Generate Verification URL
    ↓
Create QR Code from URL
    ↓
Embed in Certificate/PDF
    ↓
User Can Share/Print
```

### QR Verification Flow

```
User Scans QR Code
    ↓
Extract Verification URL/License ID
    ↓
API Request to /api/licenses/verify
    ↓
Database Lookup
    ↓
Display License Details
    ↓
Verification Status
```

## QR Code Data Structure

QR codes contain verification URLs in the format:
```
https://your-domain.com/verify?licenseId=LIC-2024-001
```

The verification page extracts the license ID and fetches license details from the backend.

## Implementation Details

### QR Code Generation Options

```typescript
interface QRGenerationOptions {
  errorCorrectionLevel?: "L" | "M" | "Q" | "H"  // H = Highest
  type?: "image/png" | "image/jpeg" | "image/webp"
  quality?: number  // 0-1
  margin?: number  // Border around QR
  width?: number  // Size in pixels
  color?: {
    dark: string  // Foreground color
    light: string  // Background color
  }
}
```

### QR Scanner Detection Methods

1. **jsQR Library** (Recommended)
   - Highly accurate QR code detection
   - Works in most modern browsers
   - Install: `npm install jsqr`

2. **Pattern Detection** (Fallback)
   - Detects QR patterns by analyzing pixel data
   - Less accurate but works without external libraries
   - Automatically used if jsQR unavailable

## Security Considerations

1. **Verification URLs**
   - Include license ID as query parameter
   - Can be rate-limited on backend
   - Verification data never stored in QR itself

2. **QR Code Scanning**
   - Scanned data immediately verified against database
   - Invalid/expired licenses rejected
   - Tampered data detected through database validation

3. **PDF/Certificate Security**
   - QR codes embedded as images
   - Verification through official URL only
   - No sensitive data in QR code content

## Usage Examples

### Generate QR Code for License

```tsx
const handleGenerateQR = async () => {
  const verificationUrl = createVerificationUrl(
    window.location.origin,
    license.id
  )
  
  const qrDataUrl = await generateQRDataURL(verificationUrl, {
    width: 300,
    errorCorrectionLevel: "H"
  })
  
  // Use qrDataUrl in image element
  <img src={qrDataUrl} alt="License QR Code" />
}
```

### Scan QR Code

```tsx
const [showScanner, setShowScanner] = useState(false)

const handleQRScan = (result: string) => {
  // result contains the verification URL or license ID
  const verifyLicense = async () => {
    const response = await fetch(
      `/api/licenses/verify?licenseNumber=${encodeURIComponent(result)}`
    )
    const data = await response.json()
    // Display verified license details
  }
}

{showScanner && (
  <QRScanner 
    onScan={handleQRScan}
    onClose={() => setShowScanner(false)}
  />
)}
```

### Download QR Code

```tsx
const handleDownloadQR = async () => {
  const verificationUrl = createVerificationUrl(
    window.location.origin,
    license.id
  )
  
  await downloadQRCode(
    verificationUrl,
    `License-${license.id}-QR.png`
  )
}
```

## Testing the QR System

### Test Cases

1. **QR Generation**
   - ✓ QR code generates on license detail page
   - ✓ QR code includes verification URL
   - ✓ QR code renders correctly in different sizes

2. **QR Scanning**
   - ✓ Scanner requests camera permission
   - ✓ Scanner detects QR codes in real-time
   - ✓ Scanned data triggers verification
   - ✓ Verification shows license details

3. **Verification**
   - ✓ Valid licenses show details
   - ✓ Invalid licenses show error
   - ✓ Expired licenses show warning

4. **PDF Integration**
   - ✓ QR code embeds in PDF
   - ✓ QR code scannable from PDF
   - ✓ Verification URL correct in QR

## Troubleshooting

### QR Code Not Scanning

1. Check camera permissions are granted
2. Ensure good lighting on QR code
3. Try jsQR library installation
4. Check browser console for errors

### Verification Failing

1. Confirm license number is valid
2. Check backend API endpoint working
3. Verify database has license records
4. Check network tab for API errors

### QR Code Not Embedding in PDF

1. Confirm QR data URL generated
2. Check PDF library supports data URLs
3. Verify image format is PNG
4. Check file size limits

## Future Enhancements

1. **Batch QR Generation**
   - Generate QR codes for multiple licenses
   - Export as zip file

2. **Advanced Scanning**
   - Support batch scanning
   - OCR for license number fallback

3. **Analytics**
   - Track QR code scans
   - Verify popular licenses
   - Geographic scan distribution

4. **Mobile App**
   - Native QR scanning
   - Offline verification
   - Biometric security

## References

- [jsQR Library](https://github.com/cozmo/jsQR)
- [QRCode.js Documentation](https://davidshimjs.github.io/qrcodejs/)
- [QR Code Specification](https://www.qr-code.co.jp/about/standards.html)
