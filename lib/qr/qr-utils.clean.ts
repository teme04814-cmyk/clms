import QRCode from 'qrcode'

/**
 * @typedef {Object} QRGenerationOptions
 * @property {'L'|'M'|'Q'|'H'} [errorCorrectionLevel]
 * @property {'image/png'|'image/jpeg'|'image/webp'} [type]
 * @property {number} [quality]
 * @property {number} [margin]
 * @property {number} [width]
 * @property {{dark:string,light:string}} [color]
 */

const DEFAULT_OPTIONS = {
  errorCorrectionLevel: 'H',
  type: 'image/png',
  quality: 0.95,
  margin: 1,
  width: 300,
  color: {
    dark: '#000000',
    light: '#FFFFFF',
  },
}

/** Generate a QR code as a data URL */
export async function generateQRDataURL(data, options) {
  const finalOptions = { ...DEFAULT_OPTIONS, ...(options || {}) }
  try {
    return await QRCode.toDataURL(data, {
      errorCorrectionLevel: finalOptions.errorCorrectionLevel,
      type: finalOptions.type,
      quality: finalOptions.quality,
      margin: finalOptions.margin,
      width: finalOptions.width,
      color: finalOptions.color,
    })
  } catch (err) {
    console.error('[v0] QR generation failed', err)
    throw err
  }
}

/** Generate a QR code onto a canvas element */
export async function generateQRCanvas(data, canvas, options) {
  const finalOptions = { ...DEFAULT_OPTIONS, ...(options || {}) }
  try {
    await QRCode.toCanvas(canvas, data, {
      errorCorrectionLevel: finalOptions.errorCorrectionLevel,
      margin: finalOptions.margin,
      width: finalOptions.width,
      color: finalOptions.color,
    })
  } catch (err) {
    console.error('[v0] QR canvas generation failed', err)
    throw err
  }
}

/** Create a license QR payload */
export function createLicenseQRData(licenseId, licenseNumber, holderName, issueDate, expiryDate, verificationUrl) {
  return {
    licenseId,
    licenseNumber,
    holderName,
    issueDate,
    expiryDate,
    verificationUrl,
    generatedAt: new Date().toISOString(),
  }
}

export function createVerificationUrl(baseUrl = typeof window !== 'undefined' ? window.location.origin : '', licenseId) {
  const url = new URL('/verify', baseUrl)
  url.searchParams.set('licenseId', licenseId)
  return url.toString()
}

export function extractLicenseNumberFromUrl(urlString) {
  try {
    const url = new URL(urlString)
    return url.searchParams.get('licenseNumber') || url.searchParams.get('token') || url.searchParams.get('licenseId')
  } catch (e) {
    return null
  }
}

export function parseQRData(qrText) {
  try {
    try {
      return JSON.parse(qrText)
    } catch {
      const s = String(qrText || '')
      return { type: 'url', value: qrText, isVerificationUrl: s.includes('/verify') }
    }
  } catch (err) {
    console.error('[v0] parseQRData error', err)
    return null
  }
}

export async function downloadQRCode(data, filename = 'qr-code.png', options) {
  const dataUrl = await generateQRDataURL(data, options)
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function copyQRToClipboard(dataUrl) {
  try {
    const blob = await fetch(dataUrl).then((r) => r.blob())
    // @ts-ignore
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
  } catch (err) {
    console.warn('[v0] copyQRToClipboard fallback to text', err)
    await navigator.clipboard.writeText(dataUrl)
  }
}
