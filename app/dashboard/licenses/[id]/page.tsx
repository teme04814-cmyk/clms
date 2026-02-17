"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, Download, ArrowLeft, Printer, Share2, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { licensesApi } from "@/lib/api/django-client"
import { generateLicensePDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { generateQRDataURL, createVerificationUrl, downloadQRCode } from "@/lib/qr/qr-utils"
import { shareLink, printPage, copyToClipboard } from "@/lib/button-actions"
import { DJANGO_API_URL, djangoApiRequest, NEXT_PUBLIC_USE_PROXY, getTokens } from "@/lib/config/django-api"

export default function LicenseDetail() {
  const params = useParams<{ id: string }>()
  const id = params?.id
  const { toast } = useToast()
  const [license, setLicense] = useState<any>(null)
  const [qrDataUrl, setQrDataUrl] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)

  const urlToDataUrl = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      try {
        const img = new Image()
        img.crossOrigin = "Anonymous"
        img.src = url
        img.onload = () => {
          const canvas = document.createElement("canvas")
          canvas.width = img.width || 1
          canvas.height = img.height || 1
          const ctx = canvas.getContext("2d")
          if (!ctx) { reject(new Error("ctx")); return }
          ctx.drawImage(img, 0, 0)
          resolve(canvas.toDataURL("image/png"))
        }
        img.onerror = (e) => reject(e as any)
      } catch (e) { reject(e as any) }
    })
  }

  const fetchBlobToDataUrl = async (url: string): Promise<string> => {
    const headers: Record<string, string> = {}
    try {
      const tokens = getTokens()
      if (tokens?.access) headers["Authorization"] = `Bearer ${tokens.access}`
    } catch {}
    const tryFetch = async (target: string) => {
      const resp = await fetch(target, { credentials: "include", headers })
      if (!resp.ok) {
        throw new Error(`Fetch failed: ${resp.status}`)
      }
      const blob = await resp.blob()
      return await new Promise<string>((resolve, reject) => {
        try {
          const reader = new FileReader()
          reader.onloadend = () => resolve(String(reader.result || ""))
          reader.onerror = (e) => reject(e)
          reader.readAsDataURL(blob)
        } catch (e) { reject(e) }
      })
    }
    const isBackendUrl = typeof window !== "undefined" && url.startsWith(DJANGO_API_URL)
    if (isBackendUrl) {
      const proxyPath = `/api/proxy/file?url=${encodeURIComponent(url)}`
      try {
        return await tryFetch(proxyPath)
      } catch {
        try { return await tryFetch(url) } catch { try { return await urlToDataUrl(url) } catch { return url } }
      }
    }
    try { return await tryFetch(url) } catch { try { return await urlToDataUrl(url) } catch { return url } }
  }

  useEffect(() => {
    const loadLicense = async () => {
      try {
        setIsLoading(true)
        const data = await licensesApi.getDetail(id as string)

        const d = data.data || {}
        
        const typeLabelMap: Record<string, string> = {
          contractor: "Contractor License",
          professional: "Professional License",
          vehicle: "Vehicle License",
          import_export: "Import/Export License",
          partnership: "Partnership License",
        }

        const registrationNumber = 
            d.registrationNumber || 
            d.licenseNumber || 
            data.license_number || 
            data.id

        const licenseData = {
          id: registrationNumber,
          type: d.type || typeLabelMap[data.license_type as keyof typeof typeLabelMap] || "License",
          category: d.category || "License",
          holderName: d.holderName || data.holder_name || "",
          companyName: d.companyName || data.company_name || "",
          registrationNumber: registrationNumber,
          issueDate: d.issueDate || data.issued_date || new Date().toISOString(),
          expiryDate: d.expiryDate || data.expiry_date || new Date().toISOString(),
          status: data.status || "active",
          verificationUrl: d.verificationUrl || "",
          qrCode: data.qr_code || "",
          licensePhoto: data.license_photo
            ? (String(data.license_photo).startsWith("http") ? String(data.license_photo) : `${DJANGO_API_URL}${String(data.license_photo)}`)
            : (d.licensePhoto
                ? (String(d.licensePhoto).startsWith("http") ? String(d.licensePhoto) : `${DJANGO_API_URL}${String(d.licensePhoto)}`)
                : null)
        }

        setLicense(licenseData)

        try {
          // Try local cache first for immediate display
          try {
            const cacheKey = `clms_license_photo_${String(licenseData.id)}`
            const cached = typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null
            if (cached && !licenseData.licensePhoto) {
              setLicense({ ...licenseData, licensePhoto: cached })
            }
          } catch {}

          // If licensePhoto points at backend URL, convert to data URL so it displays and can be embedded in PDF
          if (licenseData.licensePhoto && !String(licenseData.licensePhoto).startsWith("data:")) {
            try {
              const url = String(licenseData.licensePhoto).startsWith("http") ? String(licenseData.licensePhoto) : `${DJANGO_API_URL}${String(licenseData.licensePhoto)}`
              const dataUrl = await fetchBlobToDataUrl(url)
              setLicense({ ...licenseData, licensePhoto: dataUrl })
              try {
                const cacheKey = `clms_license_photo_${String(licenseData.id)}`
                localStorage.setItem(cacheKey, dataUrl)
              } catch {}
            } catch {}
          }
          // If missing, try to resolve from documents metadata
          if (!licenseData.licensePhoto) {
            const docs = d.documents || {}
            let docId: string | null = null
            const lt = String(data.license_type || "").toLowerCase()
            if (lt === "contractor") {
              docId = docs.profilePhoto || docs.applicantPhoto || null
            } else if (lt === "professional") {
              docId = docs.professionalPhoto || null
            } else if (lt === "import_export") {
              docId = docs.companyRepresentativePhoto || docs.companyPhoto || null
            }
            if (docId) {
              const docJson = await djangoApiRequest(`${DJANGO_API_URL}/api/documents/${String(docId)}/`, { suppressLog: true })
              const file = docJson?.file
              if (file) {
                const url = String(file).startsWith("http") ? String(file) : `${DJANGO_API_URL}${String(file)}`
                const dataUrl = await fetchBlobToDataUrl(url)
                setLicense({ ...licenseData, licensePhoto: dataUrl })
                try {
                  const cacheKey = `clms_license_photo_${String(licenseData.id)}`
                  localStorage.setItem(cacheKey, dataUrl)
                } catch {}
              }
            }
          }
        } catch {}

        // Generate verification URL and QR code
        const verificationUrl = licenseData.verificationUrl || createVerificationUrl(
          typeof window !== "undefined" ? window.location.origin : "",
          String(registrationNumber)
        )
        
        // If we didn't get a verification URL from backend, update the object
        if (!licenseData.verificationUrl) {
            licenseData.verificationUrl = verificationUrl
            setLicense({...licenseData})
        }
        
        const qrPayload = {
          id: String(licenseData.id),
          registrationNumber: String(licenseData.registrationNumber),
          type: String(licenseData.type),
          category: "License",
          holderName: String(licenseData.holderName || ""),
          companyName: String(licenseData.companyName || ""),
          issueDate: new Date(licenseData.issueDate).toISOString(),
          expiryDate: new Date(licenseData.expiryDate).toISOString(),
          status: String(licenseData.status || "active"),
          verificationUrl
        }
        const qrUrl = await generateQRDataURL(JSON.stringify(qrPayload), { width: 300 })
        setQrDataUrl(qrUrl)
      } catch (error) {
        console.error("[v0] License load error:", error)
        toast({
          title: "Error",
          description: "Failed to load license details",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadLicense()
  }, [id, toast])

  const handlePrint = () => {
    printPage()
    toast({
      title: "Print",
      description: "Print dialog opened",
    })
  }

  const handleDownloadPDF = async () => {
    if (!license) return
    setIsDownloading(true)
    try {
      const verificationUrl = typeof window !== "undefined" 
        ? `${window.location.origin}/verify?licenseNumber=${encodeURIComponent(String(license.id))}`
        : (license.verificationUrl || createVerificationUrl(undefined, license.id))
      const qrPayload = {
        id: String(license.id),
        registrationNumber: String(license.registrationNumber),
        type: String(license.type),
        category: "License",
        holderName: String(license.holderName || ""),
        companyName: String(license.companyName || ""),
        issueDate: new Date(license.issueDate).toISOString(),
        expiryDate: new Date(license.expiryDate).toISOString(),
        status: String(license.status || "active"),
        verificationUrl
      }
      const finalQrDataUrl = await generateQRDataURL(JSON.stringify(qrPayload), { width: 300 })
      const pdf = await generateLicensePDF({
        ...license,
        verificationUrl,
        qrDataUrl: finalQrDataUrl,
      })
      downloadPDF(pdf, `License-${license.id}.pdf`)
      toast({
        title: "Downloaded",
        description: "License certificate has been downloaded as PDF.",
      })
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast({
        title: "Error",
        description: "Failed to download certificate.",
        variant: "destructive",
      })
    } finally {
      setIsDownloading(false)
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(license.verificationUrl)
    toast({
      title: "Link Copied",
      description: "Verification link has been copied to clipboard.",
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-12 text-center">
            <Loader2 className="h-12 w-12 text-slate-400 mx-auto mb-4 animate-spin" />
            <p className="text-slate-600">Loading license details...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!license) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-12 text-center">
            <p className="text-red-600 font-semibold mb-4">License not found</p>
            <Button asChild>
              <Link href="/dashboard/licenses">Back to Licenses</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100">
      <header className="border-b bg-white print:hidden">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">License Certificate</h1>
                <p className="text-sm text-slate-600">{license.id}</p>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link href="/dashboard/licenses">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Licenses
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-2xl print:shadow-none border-2 border-amber-600 relative overflow-hidden">
            <span className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-amber-600 rounded-tl-sm" />
            <span className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-amber-600 rounded-tr-sm" />
            <span className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-amber-600 rounded-bl-sm" />
            <span className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-amber-600 rounded-br-sm" />
            <CardHeader className="text-center border-b bg-white text-amber-700">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Building2 className="h-12 w-12" />
              </div>
              <CardTitle className="text-3xl mb-2">{String(license.type || "License").toUpperCase()}</CardTitle>
              <CardDescription className="text-amber-700/70 text-lg">
                Construction License Management System
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8" style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(232,220,180,0.22), rgba(232,220,180,0.22) 1px, transparent 1px, transparent 8px)' }}>
              <div className="max-w-3xl mx-auto text-center">
                <div className="mx-auto w-44 h-52 border-2 border-slate-300 rounded-md bg-white flex items-center justify-center">
                  {license.licensePhoto ? (
                    <img src={license.licensePhoto} alt="License Photo" className="w-44 h-52 object-cover" />
                  ) : (
                    <div className="w-36 h-40 border border-slate-200" />
                  )}
                </div>
                <p className="mt-3 text-sm text-slate-600 tracking-wide">LICENSE NO.: {license.id}</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900">{license.holderName}</p>
                <div className="mt-3 text-sm text-slate-800">
                  <span className="font-medium">License Type:</span> {license.type} &nbsp;•&nbsp; <span className="font-medium">Company:</span> {license.companyName}
                </div>
                <div className="mt-1 text-sm text-slate-800">
                  <span className="font-medium">Category:</span> {license.category}
                </div>
                <div className="mt-2 flex items-center justify-center">
                  <Badge className="bg-emerald-600">Active</Badge>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-6 max-w-xl mx-auto text-left">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Issued Date:</p>
                    <p className="text-sm text-slate-900">
                      {new Date(license.issueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-600">Expiry Date:</p>
                    <p className="text-sm text-slate-900">
                      {new Date(license.expiryDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex items-end justify-between max-w-3xl mx-auto">
                  <div className="bg-white p-3 rounded-lg shadow-sm inline-block border-4 border-amber-600">
                    {qrDataUrl && <img src={qrDataUrl || "/placeholder.svg"} alt="License QR Code" className="w-40 h-40" />}
                  </div>
                  <div className="relative w-28 h-28">
                    <div className="absolute inset-0 rounded-full bg-amber-400 border-2 border-amber-600 shadow-md" />
                    <div className="absolute inset-0 flex items-center justify-center text-slate-800 font-semibold text-xs">APPROVED</div>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-lg">✓</div>
                  </div>
                </div>
                <div className="mt-8">
                  <div className="mx-auto w-60 border-t border-slate-300" />
                  <p className="mt-2 text-sm text-slate-700">Authorized Signature</p>
                </div>
                <div className="mt-6 bg-slate-50 p-3 rounded-md">
                  <p className="text-xs text-slate-600 break-all">{license.verificationUrl}</p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3 print:hidden justify-center">
                <Button onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print Certificate
                </Button>
                <Button asChild>
                  <Link href={`/dashboard/licenses/${id}/payment`}>
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Link>
                </Button>
                <Button variant="outline" onClick={handleShare}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share Verification Link
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
