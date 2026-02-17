"use client"

import jsPDF from "jspdf"

const loadImage = (url: string): Promise<{ data: string; width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "Anonymous"
    img.src = url
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.drawImage(img, 0, 0)
        resolve({
          data: canvas.toDataURL("image/png"),
          width: img.width,
          height: img.height,
        })
      } else {
        reject(new Error("Could not get canvas context"))
      }
    }
    img.onerror = (e) => reject(e)
  })
}

const loadImageCover = (url: string, targetWmm: number, targetHmm: number): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "Anonymous"
    img.src = url
    img.onload = () => {
      const PX_PER_MM = 4
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.floor(targetWmm * PX_PER_MM))
      canvas.height = Math.max(1, Math.floor(targetHmm * PX_PER_MM))
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        reject(new Error("Could not get canvas context"))
        return
      }
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height)
      const drawW = img.width * scale
      const drawH = img.height * scale
      const dx = (canvas.width - drawW) / 2
      const dy = (canvas.height - drawH) / 2
      ctx.drawImage(img, dx, dy, drawW, drawH)
      resolve(canvas.toDataURL("image/png"))
    }
    img.onerror = (e) => reject(e)
  })
}

const buildingIconSvgDataUrl = (color: { r: number; g: number; b: number }) => {
  const c = `rgb(${color.r},${color.g},${color.b})`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="6" y="3" width="12" height="18" rx="3" ry="3"></rect>
      <rect x="9" y="7" width="6" height="2.4" rx="1.2" ry="1.2"></rect>
      <rect x="9" y="10.5" width="6" height="2.4" rx="1.2" ry="1.2"></rect>
      <rect x="9" y="14" width="6" height="2.4" rx="1.2" ry="1.2"></rect>
    </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const handshakeSvgDataUrl = (color: { r: number; g: number; b: number }) => {
  const c = `rgb(${color.r},${color.g},${color.b})`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40" viewBox="0 0 80 40" fill="none">
      <path d="M10 22 L18 14 C22 10 28 10 32 14 L36 18 C38 20 42 20 44 18 L50 12 C54 8 60 8 64 12 L70 18" stroke="${c}" stroke-width="3" fill="none"/>
      <circle cx="40" cy="20" r="4" fill="${c}"/>
    </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const fitTextToWidth = (pdf: jsPDF, text: string, maxWidthMm: number, minSizePt: number, maxSizePt: number): number => {
  pdf.setFontSize(maxSizePt)
  const w = pdf.getTextWidth(text)
  if (w <= maxWidthMm) return maxSizePt
  const scaled = Math.max(minSizePt, Math.min(maxSizePt, Math.floor((maxWidthMm / w) * maxSizePt)))
  pdf.setFontSize(scaled)
  return scaled
}

export async function generateLicensePDF(license: {
  id: string
  type: string
  category: string
  holderName: string
  companyName: string
  registrationNumber: string
  issueDate: string
  expiryDate: string
  status: string
  qrDataUrl: string
  verificationUrl?: string
  licensePhoto?: string | null
}) {
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 12
  const gold = { r: 217, g: 119, b: 6 }
  pdf.setDrawColor(gold.r, gold.g, gold.b)
  pdf.setLineWidth(1.6)
  pdf.rect(margin, margin, pageWidth - 2 * margin, pageHeight - 2 * margin)
  pdf.setLineWidth(0.8)
  pdf.rect(margin + 3, margin + 3, pageWidth - 2 * (margin + 3), pageHeight - 2 * (margin + 3))
  pdf.setTextColor(gold.r, gold.g, gold.b)
  pdf.setFontSize(20)
  const title = String(license.type || "Professional License").toUpperCase()
  const headerStartY = margin + 8
  const logoSize = Math.max(12, Math.min(24, Math.floor(pageWidth * 0.05)))
  try {
    const logoData = await loadImage(buildingIconSvgDataUrl(gold))
    pdf.addImage(logoData.data, "PNG", pageWidth / 2 - logoSize / 2, headerStartY, logoSize, logoSize)
  } catch {}
  fitTextToWidth(pdf, title, pageWidth - 2 * margin - 20, 18, 26)
  const titleY = headerStartY + logoSize + 10
  pdf.text(title, pageWidth / 2, titleY, { align: "center" })
  pdf.setTextColor(200, 130, 50)
  pdf.setFontSize(14)
  const subY = titleY + 8
  pdf.text("Construction License Management System", pageWidth / 2, subY, { align: "center" })
  pdf.setDrawColor(220, 220, 220)
  pdf.setLineWidth(0.6)
  const dividerY = subY + 6
  pdf.line(margin + 4, dividerY, pageWidth - margin - 4, dividerY)
  pdf.setDrawColor(gold.r, gold.g, gold.b)
  pdf.setLineWidth(1.2)
  pdf.line(margin, margin, margin + 10, margin)
  pdf.line(margin, margin, margin, margin + 10)
  pdf.line(pageWidth - margin, margin, pageWidth - margin - 10, margin)
  pdf.line(pageWidth - margin, margin, pageWidth - margin, margin + 10)
  pdf.line(margin, pageHeight - margin, margin + 10, pageHeight - margin)
  pdf.line(margin, pageHeight - margin, margin, pageHeight - margin - 10)
  pdf.line(pageWidth - margin, pageHeight - margin, pageWidth - margin - 10, pageHeight - margin)
  pdf.line(pageWidth - margin, pageHeight - margin, pageWidth - margin, pageHeight - margin - 10)
  pdf.setDrawColor(236, 225, 190)
  pdf.setLineWidth(0.3)
  const bgTop = dividerY + 6
  const bgBottom = pageHeight - margin - 40
  const bgLeft = margin + 6
  const bgRight = pageWidth - margin - 6
  for (let offset = - (bgBottom - bgTop); offset < (bgRight - bgLeft); offset += 8) {
    const x1 = Math.max(bgLeft, bgLeft + offset)
    const y1 = Math.max(bgTop, bgTop - offset)
    const x2 = Math.min(bgRight, bgRight + offset)
    const y2 = Math.min(bgBottom, bgBottom - offset)
    if (x1 <= bgRight && y1 <= bgBottom) {
      pdf.line(x1, y1, x2, y2)
    }
  }
  pdf.setTextColor(0, 0, 0)
  const frameW = 60
  const frameH = 70
  const frameX = (pageWidth - frameW) / 2
  const frameY = dividerY + 6
  pdf.setDrawColor(160, 160, 160)
  pdf.setLineWidth(0.6)
  pdf.rect(frameX, frameY, frameW, frameH)
  if (license.licensePhoto) {
    try {
      const coverData = await loadImageCover(license.licensePhoto, frameW, frameH)
      pdf.addImage(coverData, "PNG", frameX, frameY, frameW, frameH)
    } catch {}
  }
  pdf.setFontSize(11)
  pdf.setTextColor(80, 80, 80)
  const licNo = `LICENSE NO.: ${String(license.registrationNumber ?? license.id)}`
  pdf.text(licNo, pageWidth / 2, frameY + frameH + 10, { align: "center" })
  pdf.setTextColor(0, 0, 0)
  const holder = String(license.holderName || "")
  fitTextToWidth(pdf, holder, pageWidth - 2 * margin - 30, 18, 30)
  pdf.text(holder, pageWidth / 2, frameY + frameH + 24, { align: "center" })
  const infoMaxWidth = pageWidth - 2 * margin - 10
  const infoSize = fitTextToWidth(pdf, `${String(license.type)} • ${String(license.companyName || "")} • ${String(license.category || "")}`, infoMaxWidth, 9, 12)
  pdf.setTextColor(60, 60, 60)
  const infoLine = [
    `License Type: ${String(license.type)}`,
    `Company: ${String(license.companyName || "")}`,
    `Category: ${String(license.category || "")}`,
  ].join("  •  ")
  const infoLines = pdf.splitTextToSize(infoLine, infoMaxWidth)
  pdf.text(infoLines, pageWidth / 2, frameY + frameH + 36, { align: "center" })
  const statusY = frameY + frameH + 48
  pdf.setFillColor(22, 163, 74)
  pdf.setTextColor(255, 255, 255)
  const pillW = 24
  const pillH = 8
  pdf.rect(pageWidth / 2 - pillW / 2, statusY - pillH, pillW, pillH, "F")
  pdf.setFontSize(9)
  pdf.text(String(license.status || "Active").toUpperCase(), pageWidth / 2, statusY - 2, { align: "center" })
  const datesY = statusY + 16
  pdf.setTextColor(0, 0, 0)
  pdf.setFontSize(11)
  const issue = new Date(license.issueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  const expiry = new Date(license.expiryDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  const leftLabel = "Issued Date:"
  const rightLabel = "Expiry Date:"
  const leftLabelX = margin + 6
  const leftLabelW = pdf.getTextWidth(leftLabel)
  const leftValueX = leftLabelX + leftLabelW + 4
  pdf.text(leftLabel, leftLabelX, datesY)
  pdf.text(String(issue), leftValueX, datesY)
  const padRight = margin + 6
  const expiryText = String(expiry)
  const expiryRightX = pageWidth - padRight
  pdf.text(expiryText, expiryRightX, datesY, { align: "right" })
  const expiryW = pdf.getTextWidth(expiryText)
  const rightLabelX = expiryRightX - expiryW - 4 - pdf.getTextWidth(rightLabel)
  pdf.text(rightLabel, rightLabelX, datesY)
  let qrX = margin + 10
  const qrBaseY = pageHeight - margin - 78
  const qrMinY = datesY + 12
  const qrMaxY = pageHeight - margin - 50
  let qrY = Math.min(qrMaxY, Math.max(qrBaseY, qrMinY))
  if (license.qrDataUrl) {
    pdf.setDrawColor(gold.r, gold.g, gold.b)
    pdf.setLineWidth(0.8)
    pdf.rect(qrX - 4, qrY - 4, 58, 58)
    pdf.addImage(license.qrDataUrl, "PNG", qrX, qrY, 50, 50)
  }
  const sealX = pageWidth - margin - 34
  const sealBaseY = pageHeight - margin - 70
  const sealMinY = datesY + 24
  const sealMaxY = pageHeight - margin - 22
  const sealY = Math.min(sealMaxY, Math.max(sealBaseY, sealMinY))
  pdf.setFillColor(234, 179, 8)
  pdf.setDrawColor(146, 118, 25)
  pdf.setLineWidth(1)
  pdf.circle(sealX, sealY, 22, "FD")
  pdf.setTextColor(40, 40, 40)
  pdf.setFontSize(10)
  pdf.text("APPROVED", sealX, sealY + 3, { align: "center" })
  pdf.setFontSize(16)
  pdf.text("✓", sealX, sealY - 6, { align: "center" })
  const sigY = pageHeight - margin - 32
  pdf.setDrawColor(160, 160, 160)
  pdf.setLineWidth(0.4)
  pdf.line(pageWidth / 2 - 30, sigY, pageWidth / 2 + 30, sigY)
  pdf.setTextColor(80, 80, 80)
  pdf.setFontSize(11)
  pdf.text("Authorized Signature", pageWidth / 2, sigY + 6, { align: "center" })
  const barY = sigY + 16
  pdf.setDrawColor(200, 200, 200)
  pdf.setFillColor(245, 245, 245)
  const barW = pageWidth - 2 * margin - 20
  pdf.rect(margin + 10, barY - 6, barW, 12, "FD")
  pdf.setTextColor(80, 80, 80)
  pdf.setFontSize(9)
  const v = String(license.verificationUrl || "")
  const barText = /^data:/i.test(v) ? "Scan the QR code to verify" : v
  pdf.text(barText, pageWidth / 2, barY, { align: "center" })
  return pdf
}

export async function generatePartnershipCertificatePDF(cert: {
  partnershipId: string
  certificateNo?: string
  type: string
  mainName: string
  mainLicense: string
  partnerName: string
  partnerLicense: string
  partners?: Array<{ name: string; license?: string; ownership?: number }>
  ownershipMain: number
  ownershipPartner: number
  startDate: string
  endDate: string
  status: string
  qrImageUrl?: string
  verificationUrl?: string
  purpose?: string
  officerName?: string
}) {
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 12
  const navy = { r: 12, g: 58, b: 122 }
  const blue = { r: 29, g: 78, b: 216 }
  const gold = { r: 217, g: 119, b: 6 }
  const ribbonBlue = { r: 23, g: 63, b: 109 }
  const red = { r: 220, g: 38, b: 38 }
  pdf.setDrawColor(navy.r, navy.g, navy.b)
  pdf.setLineWidth(2)
  pdf.rect(margin, margin, pageWidth - 2 * margin, pageHeight - 2 * margin)
  pdf.setDrawColor(gold.r, gold.g, gold.b)
  pdf.setLineWidth(1)
  pdf.rect(margin + 3, margin + 3, pageWidth - 2 * (margin + 3), pageHeight - 2 * (margin + 3))
  const headerY = margin + 12
  try {
    const logoData = await loadImage(buildingIconSvgDataUrl(blue))
    pdf.addImage(logoData.data, "PNG", margin + 8, headerY - 8, 16, 16)
  } catch {}
  pdf.setTextColor(blue.r, blue.g, blue.b)
  pdf.setFontSize(16)
  pdf.text("CLMS", margin + 28, headerY + 1)
  pdf.setTextColor(80, 80, 80)
  pdf.setFontSize(8)
  pdf.text("Construction License Management System", margin + 28, headerY + 7)
  const sealUrl = (process.env.NEXT_PUBLIC_MINISTRY_SEAL_URL || "").trim()
  if (sealUrl) {
    try {
      const proxied = `/api/proxy/file?url=${encodeURIComponent(sealUrl)}`
      const sealImg = await loadImage(proxied)
      pdf.addImage(sealImg.data, "PNG", pageWidth - margin - 26, headerY - 10, 22, 22)
    } catch {
      const sealR = 10
      const sealCx = pageWidth - margin - 18
      const sealCy = headerY
      pdf.setFillColor(navy.r, navy.g, navy.b)
      pdf.circle(sealCx, sealCy, sealR, "F")
      pdf.setTextColor(255, 215, 0)
      pdf.setFontSize(12)
      pdf.text("★", sealCx, sealCy + 4, { align: "center" })
    }
  } else {
    const sealR = 10
    const sealCx = pageWidth - margin - 18
    const sealCy = headerY
    pdf.setFillColor(navy.r, navy.g, navy.b)
    pdf.circle(sealCx, sealCy, sealR, "F")
    pdf.setTextColor(255, 215, 0)
    pdf.setFontSize(12)
    pdf.text("★", sealCx, sealCy + 4, { align: "center" })
  }
  pdf.setTextColor(60, 60, 60)
  pdf.setFontSize(7)
  pdf.text("Ministry of Urban Development & Construction", pageWidth - margin - 18, headerY + 14, { align: "center" })
  pdf.setTextColor(gold.r, gold.g, gold.b)
  const mainTitle = "CONSTRUCTION PARTNERSHIP LICENSE"
  fitTextToWidth(pdf, mainTitle, pageWidth - 2 * margin - 20, 18, 24)
  const titleY = headerY + 22
  pdf.text(mainTitle, pageWidth / 2, titleY, { align: "center" })
  const ribbonY = titleY + 8
  const rbW = pageWidth - 2 * margin - 60
  const rbH = 10
  const rbX = (pageWidth - rbW) / 2
  pdf.setFillColor(ribbonBlue.r, ribbonBlue.g, ribbonBlue.b)
  pdf.rect(rbX, ribbonY, rbW, rbH, "F")
  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(12)
  pdf.text("CERTIFICATE OF PARTNERSHIP", pageWidth / 2, ribbonY + rbH - 2, { align: "center" })
  const infoLineY = ribbonY + rbH + 10
  pdf.setTextColor(80, 80, 80)
  pdf.setFontSize(11)
  pdf.text("This certifies that the following partnership is legally registered and approved:", pageWidth / 2, infoLineY, { align: "center" })
  const namesY = infoLineY + 12
  const leftCenterX = pageWidth / 2 - 30
  const rightCenterX = pageWidth / 2 + 30
  pdf.setTextColor(0, 0, 0)
  pdf.setFont("helvetica", "bold")
  fitTextToWidth(pdf, String(cert.mainName || ""), 66, 12, 16)
  pdf.text(String(cert.mainName || "").toUpperCase(), leftCenterX, namesY, { align: "center" })
  const partnersList = Array.isArray(cert.partners) ? cert.partners.filter(p => String(p.name || "").trim().length > 0) : []
  if (partnersList.length <= 1) {
    const displayPartner = partnersList.length === 1 ? partnersList[0].name : cert.partnerName
    fitTextToWidth(pdf, String(displayPartner || ""), 66, 12, 16)
    pdf.text(String(displayPartner || "").toUpperCase(), rightCenterX, namesY, { align: "center" })
  } else {
    pdf.setFontSize(10)
    pdf.text("PARTNERS", rightCenterX, namesY, { align: "center" })
    pdf.setFontSize(9)
    const startY = namesY + 6
    const colW = 60
    const colX = rightCenterX - colW / 2
    let y = startY
    const lineH = 5
    const maxLines = 6
    const items = partnersList.map(p => {
      const parts: string[] = [String(p.name || "").toUpperCase()]
      const own = typeof p.ownership === "number" ? p.ownership : (p.ownership != null ? Number(p.ownership) : NaN)
      const ownValid = !isNaN(own as number)
      if (ownValid) parts.push(`(${Math.round(Number(own))}%)`)
      if (p.license) parts.push(`• ${String(p.license)}`)
      return parts.join(" ")
    })
    for (let i = 0; i < items.length && i < maxLines; i++) {
      const line = items[i]
      const lines = pdf.splitTextToSize(line, colW)
      pdf.text(lines, colX, y)
      y += Array.isArray(lines) ? lines.length * lineH : lineH
    }
    if (items.length > maxLines) {
      const remaining = items.slice(maxLines).join(", ")
      const moreLines = pdf.splitTextToSize(remaining, colW)
      pdf.text(moreLines, colX, y)
    }
  }
  pdf.setFont("helvetica", "normal")
  pdf.setTextColor(60, 60, 60)
  pdf.setFontSize(9)
  pdf.text(`License No. ${String(cert.mainLicense || "")}`, leftCenterX, namesY + 6, { align: "center" })
  const partnerLicText = partnersList.length > 1 ? "" : `License No. ${String(cert.partnerLicense || "")}`
  if (partnerLicText) pdf.text(partnerLicText, rightCenterX, namesY + 6, { align: "center" })
  pdf.setDrawColor(210, 210, 210)
  pdf.setLineWidth(0.5)
  const sepY1 = namesY + 12
  pdf.line(margin + 20, sepY1, pageWidth - margin - 20, sepY1)
  const sepY2 = sepY1 + 8
  pdf.line(margin + 30, sepY2, pageWidth - margin - 30, sepY2)
  try {
    const hs = await loadImage(handshakeSvgDataUrl(gold))
    pdf.addImage(hs.data, "PNG", pageWidth / 2 - 12, namesY - 6, 24, 12)
  } catch {}
  const bannerY = namesY + 18
  const percentText = `Joint Venture Partnership (${String(cert.ownershipMain)}% • ${String(cert.ownershipPartner)}%)`
  pdf.setFillColor(gold.r, gold.g, gold.b)
  const bW = Math.min(pageWidth - 2 * margin - 40, Math.max(80, pdf.getTextWidth(percentText) + 16))
  const bX = (pageWidth - bW) / 2
  const bH = 10
  pdf.rect(bX, bannerY, bW, bH, "F")
  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(10)
  pdf.text(percentText, pageWidth / 2, bannerY + bH - 2, { align: "center" })
  const detailsY = bannerY + bH + 12
  pdf.setTextColor(0, 0, 0)
  pdf.setFontSize(10)
  const pidText = `Partnership ID: ${String(cert.certificateNo || cert.partnershipId || "")}`
  pdf.text(pidText, margin + 10, detailsY)
  const expiryText = new Date(cert.endDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  pdf.text(`Valid Until: ${expiryText}`, margin + 10, detailsY + 7)
  const authText = `Authorized for: ${String(cert.purpose || "")}`
  const authLines = pdf.splitTextToSize(authText, pageWidth - 2 * margin - 40)
  pdf.text(authLines, margin + 10, detailsY + 14)
  const qrY = pageHeight - margin - 70
  const qrX = margin + 10
  if (cert.qrImageUrl) {
    try {
      const qrImg = await loadImage(cert.qrImageUrl)
      pdf.setDrawColor(navy.r, navy.g, navy.b)
      pdf.setLineWidth(0.8)
      pdf.rect(qrX - 4, qrY - 4, 58, 58)
      pdf.addImage(qrImg.data, "PNG", qrX, qrY, 50, 50)
      pdf.setFillColor(navy.r, navy.g, navy.b)
      pdf.rect(qrX + 6, qrY + 54, 38, 7, "F")
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(8)
      pdf.text("SCAN TO VERIFY", qrX + 25, qrY + 59, { align: "center" })
    } catch {}
  }
  const waxX = pageWidth / 2
  const waxY = pageHeight - margin - 48
  pdf.setFillColor(red.r, red.g, red.b)
  pdf.circle(waxX, waxY, 18, "F")
  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(10)
  pdf.text("APPROVED", waxX, waxY + 3, { align: "center" })
  pdf.setDrawColor(200, 180, 160)
  pdf.setLineWidth(0.6)
  pdf.line(waxX - 28, waxY + 16, waxX - 6, waxY + 16)
  pdf.line(waxX + 6, waxY + 16, waxX + 28, waxY + 16)
  const sigBaseY = pageHeight - margin - 26
  const sigLeftX = pageWidth - margin - 72
  const sigRightX = pageWidth - margin - 12
  pdf.setDrawColor(160, 160, 160)
  pdf.setLineWidth(0.4)
  pdf.line(sigLeftX, sigBaseY, sigRightX, sigBaseY)
  pdf.setTextColor(0, 0, 0)
  pdf.setFontSize(9)
  pdf.text("Approved by", sigLeftX, sigBaseY - 4)
  if (cert.officerName) {
    pdf.setFontSize(11)
    pdf.text(String(cert.officerName), (sigLeftX + sigRightX) / 2, sigBaseY - 1, { align: "center" })
  }
  pdf.setFontSize(8)
  pdf.setTextColor(80, 80, 80)
  pdf.text("Licensing Officer", (sigLeftX + sigRightX) / 2, sigBaseY + 6, { align: "center" })
  const issueText = new Date(cert.startDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  pdf.setFontSize(9)
  pdf.setTextColor(0, 0, 0)
  pdf.text(`Issued Date: ${issueText}`, sigLeftX, sigBaseY + 14)
  const bottomY = pageHeight - margin - 10
  const bottomW = pageWidth - 2 * margin - 40
  const bottomX = (pageWidth - bottomW) / 2
  const bottomH = 8
  pdf.setFillColor(navy.r, navy.g, navy.b)
  pdf.rect(bottomX, bottomY, bottomW, bottomH, "F")
  pdf.setFillColor(255, 255, 255)
  pdf.rect(bottomX - 8, bottomY + 2, 8, bottomH - 4, "F")
  pdf.rect(bottomX + bottomW, bottomY + 2, 8, bottomH - 4, "F")
  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(9)
  pdf.text("VALID & ACTIVE UNDER CLMS REGULATIONS", pageWidth / 2, bottomY + bottomH - 2, { align: "center" })
  const v = String(cert.verificationUrl || "")
  if (!/^data:/i.test(v) && v) {
    pdf.setTextColor(80, 80, 80)
    pdf.setFontSize(9)
    pdf.text(v, pageWidth / 2, bottomY - 6, { align: "center" })
  }
  return pdf
}
export async function generateApplicationPDF(application: {
  id: string
  type: string
  applicantName: string
  companyName: string
  email: string
  phone: string
  submittedDate: string
  status: string
  details: any
  documents: any[]
  data?: any
  subtype?: string
}) {
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 15

  // Header
  pdf.setFillColor(37, 99, 235)
  pdf.rect(0, 0, pageWidth, 40, "F")
  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(24)
  pdf.text("APPLICATION REPORT", pageWidth / 2, 20, { align: "center" })

  pdf.setTextColor(0, 0, 0)
  pdf.setFontSize(10)
  let yPosition = 55

  // Application Details
  pdf.setFont("helvetica", "bold")
  pdf.text("APPLICATION DETAILS", margin, yPosition)
  yPosition += 8
  pdf.setFont("helvetica", "normal")

  const appDetails = [
    ["Application ID:", application.id],
    ["Type:", application.type],
    ["Status:", application.status.toUpperCase()],
    ["Applicant Name:", application.applicantName],
    ["Company:", application.companyName],
    ["Email:", application.email],
    ["Phone:", application.phone],
    ["Submitted:", new Date(application.submittedDate).toLocaleDateString()],
  ]

  appDetails.forEach(([label, value]) => {
    pdf.setFont("helvetica", "bold")
    pdf.text(label, margin, yPosition)
    pdf.setFont("helvetica", "normal")
    pdf.text(String(value), margin + 55, yPosition)
    yPosition += 6
  })

  yPosition += 5

  // License Details
  pdf.setFont("helvetica", "bold")
  pdf.text("LICENSE DETAILS", margin, yPosition)
  yPosition += 8
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)

  // Defensive: `application.details` may be undefined coming from the API. Accept `data` as well.
  const details = application.details ?? application.data ?? {}
  const licenseType = details.licenseType ?? details.license_type ?? application.type ?? ""
  const businessType = details.businessType ?? details.business_type ?? ""
  const registrationNumber = details.registrationNumber ?? details.registration_number ?? details.regNumber ?? ""
  const taxId = details.taxId ?? details.tax_id ?? details.tax ?? ""
  const yearsInBusiness = details.yearsInBusiness ?? details.years_in_business ?? details.years ?? ""
  const workScopes = Array.isArray(details.workScopes)
    ? details.workScopes.join(", ")
    : typeof details.workScopes === "string"
    ? details.workScopes
    : ""

  const licenseDetails = [
    ["License Type:", licenseType],
    ["Subtype:", details.subtype ?? application.subtype ?? ""],
    ["Business Type:", businessType],
    ["Registration Number:", registrationNumber],
    ["Tax ID:", taxId],
    ["Years in Business:", yearsInBusiness],
    ["Work Scopes:", workScopes],
  ]

  licenseDetails.forEach(([label, value]) => {
    if (value) {
      pdf.setFont("helvetica", "bold")
      pdf.text(label, margin, yPosition)
      pdf.setFont("helvetica", "normal")
      const maxWidth = pageWidth - margin - 55 - margin
      const lines = pdf.splitTextToSize(String(value), maxWidth)
      pdf.text(lines, margin + 55, yPosition)
      yPosition += lines.length * 6 + 2
    }
  })

  return pdf
}

export async function generateReportPDF(config: {
  reportType: string
  timeRange: string
  data: any[]
  includeCharts: boolean
  includeDetails: boolean
}) {
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 15

  // Header
  pdf.setFillColor(37, 99, 235)
  pdf.rect(0, 0, pageWidth, 40, "F")

  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(24)
  const reportTitle = config.reportType.charAt(0).toUpperCase() + config.reportType.slice(1).replace(/([A-Z])/g, " $1")
  pdf.text(reportTitle.toUpperCase() + " REPORT", pageWidth / 2, 15, { align: "center" })
  pdf.setFontSize(10)
  pdf.text(`Generated: ${new Date().toLocaleDateString()} | Period: ${config.timeRange}`, pageWidth / 2, 28, {
    align: "center",
  })

  pdf.setTextColor(0, 0, 0)
  pdf.setFontSize(10)
  let yPosition = 55

  // Executive Summary
  pdf.setFontSize(12)
  pdf.setFont("helvetica", "bold")
  pdf.text("Executive Summary", margin, yPosition)
  yPosition += 8
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)

  const summary = `This report provides a comprehensive overview of ${config.reportType} for the ${config.timeRange} period. The data includes ${config.data.length} records analyzed for trends, patterns, and key metrics.`
  const summaryLines = pdf.splitTextToSize(summary, pageWidth - 2 * margin)
  pdf.text(summaryLines, margin, yPosition)
  yPosition += summaryLines.length * 5 + 5

  // Data Table
  if (config.includeDetails && config.data.length > 0) {
    pdf.setFontSize(11)
    pdf.setFont("helvetica", "bold")
    pdf.text("Data Details", margin, yPosition)
    yPosition += 8
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(8)

    // Column headers
    const columns = Object.keys(config.data[0])
    const columnWidth = (pageWidth - 2 * margin) / columns.length

    // Header row
    pdf.setFillColor(37, 99, 235)
    pdf.setTextColor(255, 255, 255)
    columns.forEach((col, index) => {
      pdf.text(col.toUpperCase().substring(0, 15), margin + index * columnWidth + 2, yPosition)
    })
    yPosition += 6

    // Data rows
    pdf.setTextColor(0, 0, 0)
    config.data.slice(0, 10).forEach((row) => {
      columns.forEach((col, index) => {
        const value = String(row[col]).substring(0, 20)
        pdf.text(value, margin + index * columnWidth + 2, yPosition)
      })
      yPosition += 5
      if (yPosition > 270) {
        pdf.addPage()
        yPosition = 15
      }
    })
  }

  // Key Metrics
  yPosition += 5
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(11)
  pdf.text("Key Metrics", margin, yPosition)
  yPosition += 8
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)

  const metrics = [
    [`Total Records: ${config.data.length}`],
    [`Report Period: ${config.timeRange}`],
    [`Generated: ${new Date().toLocaleDateString()}`],
  ]

  metrics.forEach(([metric]) => {
    pdf.text(metric, margin, yPosition)
    yPosition += 6
  })

  // Footer
  pdf.setFontSize(8)
  pdf.setTextColor(128, 128, 128)
  pdf.text("Confidential - Construction License Management System", margin, 285)

  return pdf
}
