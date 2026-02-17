// Single, clean TypeScript QR utilities module
import QRCode from 'qrcode'

export interface QRGenerationOptions {
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'
  type?: 'image/png' | 'image/jpeg' | 'image/webp'
  quality?: number
  margin?: number
  width?: number
  color?: { dark: string; light: string }
}

const DEFAULT_OPTIONS: QRGenerationOptions = {
  errorCorrectionLevel: 'H',
  type: 'image/png',
  quality: 0.95,
  margin: 1,
  width: 300,
  color: { dark: '#000000', light: '#FFFFFF' },
}

export interface LicenseQRData {
  licenseId: string
  licenseNumber: string
  holderName: string
  issueDate: string
  expiryDate: string
  verificationUrl: string
  generatedAt: string
}

export async function generateQRDataURL(data: string, options?: Partial<QRGenerationOptions>): Promise<string> {
  try {
    const finalOptions = { ...DEFAULT_OPTIONS, ...(options || {}) }
    return await QRCode.toDataURL(data, {
      errorCorrectionLevel: finalOptions.errorCorrectionLevel,
      type: finalOptions.type,
      quality: finalOptions.quality,
      margin: finalOptions.margin,
      width: finalOptions.width,
      color: finalOptions.color,
    })
  } catch (err) {
    console.error('[qr-utils] generateQRDataURL failed', err)
    throw err
  }
}

export async function generateQRCanvas(data: string, canvas: HTMLCanvasElement, options?: Partial<QRGenerationOptions>): Promise<void> {
  const finalOptions = { ...DEFAULT_OPTIONS, ...(options || {}) }
  try {
    await QRCode.toCanvas(canvas, data, {
      errorCorrectionLevel: finalOptions.errorCorrectionLevel,
      margin: finalOptions.margin,
      width: finalOptions.width,
      color: finalOptions.color,
    })
  } catch (err) {
    console.error('[qr-utils] generateQRCanvas failed', err)
    throw err
  }
}

export function createLicenseQRData(licenseId: string, licenseNumber: string, holderName: string, issueDate: string, expiryDate: string, verificationUrl: string): LicenseQRData {
  return { licenseId, licenseNumber, holderName, issueDate, expiryDate, verificationUrl, generatedAt: new Date().toISOString() }
}

export function createVerificationUrl(
  baseUrl: string = typeof window !== 'undefined' ? window.location.origin : '',
  licenseIdOrNumber: string,
  licenseNumber?: string
): string {
  const url = new URL('/verify', baseUrl)

  // Public verification is done by license number, so always include it.
  // If an explicit licenseNumber is provided, prefer that; otherwise
  // fall back to the identifier passed in.
  const numberForQuery = licenseNumber || licenseIdOrNumber
  url.searchParams.set('licenseNumber', numberForQuery)

  return url.toString()
}

export function extractLicenseNumberFromUrl(urlString: string): string | null {
  try {
    const url = new URL(urlString)
    return url.searchParams.get('licenseNumber') || url.searchParams.get('token') || url.searchParams.get('licenseId')
  } catch (e) {
    return null
  }
}

export function parseQRData(qrText: string): Record<string, any> | null {
  try {
    try {
      return JSON.parse(qrText)
    } catch {
      const s = String(qrText || '')
      return { type: 'url', value: qrText, isVerificationUrl: s.includes('/verify') }
    }
  } catch (err) {
    console.error('[qr-utils] parseQRData error', err)
    return null
  }
}

export async function downloadQRCode(data: string, filename = 'qr-code.png', options?: Partial<QRGenerationOptions>): Promise<void> {
  let dataUrl = data
  // If data is already a data URL, use it directly; otherwise generate QR code
  if (!data.startsWith('data:image/')) {
    dataUrl = await generateQRDataURL(data, options)
  }
  
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function copyQRToClipboard(dataUrl: string): Promise<void> {
  try {
    const blob = await fetch(dataUrl).then((r) => r.blob())
    // @ts-ignore
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
  } catch (err) {
    console.warn('[qr-utils] copyQRToClipboard fallback to text', err)
    await navigator.clipboard.writeText(dataUrl)
  }
}
