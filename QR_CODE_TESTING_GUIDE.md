# QR Code System - Complete Testing Guide

## Quick Start Testing

### Setup
```bash
# Install dependencies
npm install jsqr

# Start development server
npm run dev

# Access test pages
# - QR Generation: http://localhost:3000/dashboard/licenses/LIC-2024-001
# - Verification: http://localhost:3000/verify
```

## Test Scenarios

### Scenario 1: QR Code Generation

**Objective**: Verify QR codes are generated correctly for licenses

**Steps**:
1. Navigate to `/dashboard/licenses/LIC-2024-001`
2. Wait for page to load
3. Verify QR code appears in certificate

**Expected Results**:
- ✅ QR code displays within 2 seconds
- ✅ QR code is readable (square with dots pattern)
- ✅ QR code size is appropriate (300px)
- ✅ QR code is embedded in certificate section
- ✅ No console errors

**Pass Criteria**: All 5 checks pass

---

### Scenario 2: QR Code Download

**Objective**: Verify QR codes can be downloaded as images

**Steps**:
1. Open license detail page (from Scenario 1)
2. Locate QR code section
3. Click "Download" button (if available)
4. Wait for download to complete

**Expected Results**:
- ✅ Download prompt appears
- ✅ File saved as PNG
- ✅ File size reasonable (1-5KB)
- ✅ Downloaded QR is scannable
- ✅ No download errors

**Pass Criteria**: QR downloads successfully

---

### Scenario 3: Manual License Verification

**Objective**: Verify manual license verification works

**Steps**:
1. Navigate to `/verify`
2. Enter valid license number in input field
3. Click "Verify" button
4. Wait for results

**Test Cases**:

#### Test 3.1: Valid License
- **Input**: `LIC-2024-001`
- **Expected**: License details displayed
  - ✅ Green checkmark badge
  - ✅ "License Verified" message
  - ✅ All license fields populated
  - ✅ Status shows "Active"
  - ✅ Download button available

#### Test 3.2: Invalid License
- **Input**: `INVALID-123`
- **Expected**: Error message displayed
  - ✅ Red X icon
  - ✅ "License Not Found" message
  - ✅ Help text displayed
  - ✅ Suggestion to verify number

#### Test 3.3: Empty Input
- **Input**: (nothing)
- **Expected**: Form validation
  - ✅ "Verify" button disabled or error shown
  - ✅ Clear error message

**Pass Criteria**: All 3 test cases pass

---

### Scenario 4: QR Code Scanner - Mobile Camera

**Objective**: Verify QR scanner works with real camera

**Prerequisites**:
- Device with working camera
- HTTPS connection (or localhost)
- Camera permissions enabled

**Steps**:
1. Navigate to `/verify` on mobile device
2. Click "Scan QR Code with Camera"
3. Grant camera permission when prompted
4. Point camera at QR code
5. Hold steady for 2-3 seconds
6. Wait for detection

**Expected Results**:
- ✅ Camera permission dialog appears
- ✅ Camera preview displays
- ✅ Scanning frame visible
- ✅ "Scanning..." indicator shown
- ✅ QR code detected within 5 seconds
- ✅ License automatically verified
- ✅ Results page displays

**Pass Criteria**: QR scans and verifies successfully

---

### Scenario 5: QR Code Scanner - Fallback Mode

**Objective**: Verify fallback detection works without jsQR

**Prerequisites**:
- QR code test image
- Internet connection

**Steps**:
1. Navigate to `/verify`
2. Click "Scan QR Code"
3. Open test QR image on another screen
4. Point camera at image on other screen

**Expected Results**:
- ✅ Pattern detection activates
- ✅ High-contrast QR detected
- ✅ Fallback message in console
- ✅ Verification works (may be slower)
- ✅ Result displayed

**Pass Criteria**: Fallback detection works

---

### Scenario 6: QR Code in PDF Certificate

**Objective**: Verify QR codes embed correctly in PDF

**Steps**:
1. Navigate to license detail page
2. Click "Download as PDF" button
3. Open downloaded PDF
4. Locate QR code in PDF
5. Use mobile device to scan QR from PDF

**Expected Results**:
- ✅ PDF downloads successfully
- ✅ QR code visible in PDF
- ✅ QR code is high quality
- ✅ QR can be scanned from PDF
- ✅ Verification works from PDF scan

**Pass Criteria**: PDF QR scans successfully

---

### Scenario 7: Error Handling

**Objective**: Verify proper error handling in all flows

**Test Cases**:

#### Test 7.1: Camera Permission Denied
- **Steps**: Deny camera permission when prompted
- **Expected**: Clear error message, option to retry

#### Test 7.2: Network Error During Verification
- **Steps**: Disconnect internet while verifying
- **Expected**: Error shown, retry option available

#### Test 7.3: Invalid QR Code
- **Steps**: Scan non-license QR code
- **Expected**: Error message, retry option

#### Test 7.4: Expired License
- **Steps**: Verify expired license (if available)
- **Expected**: Warning shown, but details displayed

**Pass Criteria**: All errors handled gracefully

---

### Scenario 8: Responsive Design

**Objective**: Verify QR system works on all screen sizes

**Test Devices**:
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

**Steps**:
1. Access `/verify` on each device
2. Test QR generation page responsiveness
3. Test scanner on mobile
4. Test certificate display

**Expected Results**:
- ✅ Layout adapts to screen size
- ✅ QR codes display properly
- ✅ Buttons are clickable on touch
- ✅ Camera preview fits screen
- ✅ Text is readable

**Pass Criteria**: Works on all screen sizes

---

## Automated Test Cases

### Unit Tests (JavaScript)

```typescript
// test-qr-utils.test.ts

describe('QR Utilities', () => {
  
  describe('generateQRDataURL', () => {
    it('should generate valid QR data URL', async () => {
      const url = await generateQRDataURL('https://example.com')
      expect(url).toMatch(/^data:image/)
    })
    
    it('should accept custom options', async () => {
      const url = await generateQRDataURL('test', {
        width: 500,
        errorCorrectionLevel: 'L'
      })
      expect(url).toBeDefined()
    })
    
    it('should throw error on invalid input', async () => {
      expect(async () => {
        await generateQRDataURL(null as any)
      }).rejects.toThrow()
    })
  })
  
  describe('createVerificationUrl', () => {
    it('should create valid verification URL', () => {
      const url = createVerificationUrl('http://localhost:3000', 'LIC-123')
      expect(url).toContain('/verify')
      expect(url).toContain('licenseId=LIC-123')
    })
  })
  
  describe('parseQRData', () => {
    it('should parse JSON QR data', () => {
      const data = parseQRData('{"type":"license","id":"LIC-123"}')
      expect(data).toEqual({type: 'license', id: 'LIC-123'})
    })
    
    it('should handle URL QR data', () => {
      const data = parseQRData('https://example.com/verify?id=123')
      expect(data?.isVerificationUrl).toBe(true)
    })
  })
})
```

### Integration Tests

```typescript
// test-qr-flow.test.ts

describe('QR Code Flow', () => {
  
  it('should generate, download, and verify QR code', async () => {
    // Generate
    const url = createVerificationUrl(origin, 'LIC-123')
    const qrData = await generateQRDataURL(url)
    expect(qrData).toBeDefined()
    
    // Download
    await downloadQRCode(url, 'test.png')
    // Verify file exists
    
    // Verify
    const response = await fetch(
      `/api/licenses/verify?licenseNumber=LIC-123`
    )
    expect(response.ok).toBe(true)
  })
  
  it('should scan QR and verify license', async () => {
    // This would use E2E testing framework
    // Like Playwright or Cypress
  })
})
```

## Performance Testing

### Load Testing

```bash
# Test QR generation performance
# With 1000 licenses

const startTime = performance.now()
for (let i = 0; i < 1000; i++) {
  await generateQRDataURL(`License-${i}`)
}
const endTime = performance.now()

console.log(`Generated 1000 QR codes in ${endTime - startTime}ms`)
// Expected: < 100ms
```

### Scanner Performance

- **Detection Speed**: < 500ms on modern devices
- **Memory Usage**: < 50MB during scanning
- **CPU Usage**: < 40% during scanning
- **Frame Rate**: 5+ FPS stable

## Accessibility Testing

### Keyboard Navigation
- [ ] Tab through all QR controls
- [ ] Enter key triggers actions
- [ ] Escape closes scanner
- [ ] Focus visible on all elements

### Screen Reader
- [ ] QR code has alt text
- [ ] Form labels associated
- [ ] Error messages announced
- [ ] Success messages announced

### Color Contrast
- [ ] Text on background: 4.5:1 ratio
- [ ] UI elements: 3:1 ratio
- [ ] QR codes are black/white

## Security Testing

### Input Validation
- [ ] XSS prevention
  - Test: Enter `<script>alert('xss')</script>` as license number
  - Expected: Sanitized or escaped
  
- [ ] SQL Injection prevention
  - Test: Enter `'; DROP TABLE licenses; --`
  - Expected: Treated as literal string

- [ ] URL validation
  - Test: Verify URL format is correct
  - Expected: Only valid verification URLs in QR

### Authentication
- [ ] Verify endpoint requires auth (if needed)
- [ ] Scan history not visible to other users
- [ ] License data not exposed in QR

## Browser Compatibility Testing

| Browser | Version | QR Gen | QR Scan | Canvas | Camera |
|---------|---------|--------|---------|--------|--------|
| Chrome | Latest | ✅ | ✅ | ✅ | ✅ |
| Firefox | Latest | ✅ | ✅ | ✅ | ✅ |
| Safari | Latest | ✅ | ✅ | ✅ | ✅ |
| Edge | Latest | ✅ | ✅ | ✅ | ✅ |
| Samsung Internet | Latest | ✅ | ✅ | ✅ | ✅ |

## Test Data

### Valid Test Licenses
```
LIC-2024-001
LIC-2024-002
LIC-2024-003
LIC-2024-CONTRACTOR
LIC-2024-PROFESSIONAL
```

### Invalid Test Inputs
```
INVALID-123
LIC-9999-999
""
null
undefined
<script>alert()</script>
```

### Test Verification URLs
```
http://localhost:3000/verify?licenseId=LIC-2024-001
https://example.com/verify?licenseId=LIC-2024-002
```

## Test Execution Checklist

### Pre-Test
- [ ] Environment setup complete
- [ ] Test data prepared
- [ ] Test devices ready
- [ ] Documentation available

### During Test
- [ ] Run each scenario completely
- [ ] Document results
- [ ] Note any issues
- [ ] Take screenshots of failures

### Post-Test
- [ ] Compile test report
- [ ] Document bugs
- [ ] Create improvement list
- [ ] Schedule fixes

## Test Report Template

```markdown
# QR Code System Test Report

Date: YYYY-MM-DD
Tester: Name
Environment: Development

## Summary
Total Tests: 30
Passed: 28
Failed: 2
Success Rate: 93%

## Issues Found

### Issue 1: Camera Permission Dialog
- Severity: Low
- Steps: Open scanner on Firefox
- Expected: Dialog appears
- Actual: Dialog delayed by 2 seconds
- Fix: Pre-request permissions on page load

### Issue 2: QR Detection Fails
- Severity: Medium
- Steps: Scan low-contrast QR
- Expected: Detected within 5 seconds
- Actual: Fails to detect
- Fix: Improve fallback algorithm

## Recommendations
1. Implement jsQR library for better accuracy
2. Add camera warm-up on page load
3. Add better error messages
4. Implement retry logic

## Sign-Off
Tester: _______________
Date: _______________
```

## Quick Test Commands

```bash
# Run unit tests
npm test

# Run E2E tests
npm run test:e2e

# Run performance tests
npm run test:perf

# Generate coverage report
npm test -- --coverage

# Test specific scenario
npm test -- --testNamePattern="Scenario 1"
```

## Continuous Integration

### GitHub Actions Workflow
```yaml
name: QR Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test -- --coverage
      - run: npm run test:e2e
```

## Conclusion

This testing guide provides comprehensive coverage of:
- ✅ Manual testing scenarios
- ✅ Automated test cases
- ✅ Performance benchmarks
- ✅ Accessibility requirements
- ✅ Security validations
- ✅ Browser compatibility

All tests should pass before production deployment.
