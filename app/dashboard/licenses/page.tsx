"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, Download, QrCode, CreditCard, ArrowLeft, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateQRDataURL, createVerificationUrl } from "@/lib/qr/qr-utils"
import { generateLicensePDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { licensesApi } from "@/lib/api/django-client"
import { DJANGO_API_URL, djangoApiRequest, getTokens, NEXT_PUBLIC_USE_PROXY } from "@/lib/config/django-api"
import { getCachedLicenses, removeCachedLicense } from "@/lib/storage/licenses-cache"

export default function MyLicenses() {
  const router = useRouter()
  const { toast } = useToast()
  const [licenses, setLicenses] = useState<any[]>([])
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(null)
  const [payAmount, setPayAmount] = useState<string>("500")
  const [payCard, setPayCard] = useState("")
  const [payExpiry, setPayExpiry] = useState("")
  const [payCvv, setPayCvv] = useState("")
  const [payingId, setPayingId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [newLicenseBanner, setNewLicenseBanner] = useState(false)

  useEffect(() => {
    const migrateCachedAndFetchLicenses = async () => {
      try {
        setIsLoading(true)

        // 1) Push any cached (frontend-only) licenses to the backend
        const cached = getCachedLicenses()
        if (cached.length) {
          for (const c of cached) {
            try {
              const normalizeType = (t?: string) => {
                if (!t) return "contractor"
                const map: Record<string, string> = {
                  contractor: "contractor",
                  professional: "professional",
                  import_export: "import_export",
                  partnership: "partnership",
                  vehicle: "vehicle",
                }
                // if it already matches a backend choice, use as-is; otherwise default
                return map[t as keyof typeof map] ?? "contractor"
              }

              const license_type = normalizeType(c.type)
              const licenseNumber = String(c.id)

              const payload = {
                license_type,
                data: {
                  licenseNumber,
                  holderName: c.holderName || null,
                  companyName: c.companyName || null,
                  registrationNumber: licenseNumber,
                  verificationUrl: c.verificationUrl || null,
                },
                status: c.status || "active",
              }

              // If creation fails, leave it in cache to retry later
              await licensesApi.create(payload)
              removeCachedLicense(c.id)
            } catch (e) {
              console.warn("[v0] failed to migrate cached license to backend", c, e)
            }
          }
        }

        // 2) Fetch the authoritative list from backend
        const data = await licensesApi.list()
        const serverLicenses = Array.isArray(data) ? data : []

        // Normalize backend License objects into the shape expected by this UI.
        const normalized = serverLicenses.map((lic: any) => {
          const d = lic.data || {}

          const registrationNumber =
            d.registrationNumber ||
            d.licenseNumber ||
            lic.license_number ||
            lic.id

          const issueDate =
            d.issueDate ||
            lic.issued_date ||
            lic.created_at ||
            new Date().toISOString()

          const expiryDate =
            d.expiryDate ||
            lic.expiry_date ||
            issueDate

          const typeLabelMap: Record<string, string> = {
            contractor: "Contractor License",
            professional: "Professional License",
            vehicle: "Vehicle License",
            import_export: "Import/Export License",
            partnership: "Partnership License",
          }

          const type =
            d.type ||
            typeLabelMap[lic.license_type as keyof typeof typeLabelMap] ||
            "License"

          const verificationUrl =
            d.verificationUrl ||
            (typeof window !== "undefined"
              ? `${window.location.origin}/verify?licenseNumber=${encodeURIComponent(
                  String(registrationNumber),
                )}`
              : `/verify?licenseNumber=${encodeURIComponent(
                  String(registrationNumber),
                )}`)

          const photoRaw = lic.license_photo || d.licensePhoto || null
          const licensePhoto = photoRaw
            ? (String(photoRaw).startsWith("http") ? String(photoRaw) : `${DJANGO_API_URL}${String(photoRaw)}`)
            : null
          const docs = d.documents || {}
          let docId: string | null = null
          try {
            const lt = String(lic.license_type || "").toLowerCase()
            if (lt === "contractor") {
              docId = docs.profilePhoto || docs.applicantPhoto || null
            } else if (lt === "professional") {
              docId = docs.professionalPhoto || null
            } else if (lt === "import_export") {
              docId = docs.companyRepresentativePhoto || docs.companyPhoto || null
            }
          } catch {}

          return {
            id: lic.id,
            displayId: registrationNumber,
            type,
            category: d.category || "License",
            holderName: d.holderName || "",
            companyName: d.companyName || "",
            issueDate,
            expiryDate,
            status: lic.status || "active",
            verificationUrl,
            licensePhoto,
            __docId: docId,
          }
        })

        setLicenses(normalized)

        // Resolve photos:
        // 1) If licensePhoto points at backend URL, convert to data URL with auth
        // 2) If missing, try to load from documents API
        try {
          const updated = [...normalized]
          for (let i = 0; i < updated.length; i++) {
            const item = updated[i]
            // Convert existing backend-hosted photo to data URL so <img> and PDF work with auth
            if (item.licensePhoto && !String(item.licensePhoto).startsWith("data:")) {
              try {
                const url = String(item.licensePhoto).startsWith("http") ? String(item.licensePhoto) : `${DJANGO_API_URL}${String(item.licensePhoto)}`
                const dataUrl = await fetchBlobToDataUrl(url)
                updated[i] = { ...item, licensePhoto: dataUrl }
                try {
                  const cacheKey = `clms_license_photo_${String(item.displayId || item.id)}`
                  localStorage.setItem(cacheKey, dataUrl)
                } catch {}
              } catch {}
            }
            // Fallback: fetch from documents if no photo yet
            if ((!updated[i].licensePhoto || !String(updated[i].licensePhoto).startsWith("data:")) && item.__docId) {
              try {
                const docJson = await djangoApiRequest(`${DJANGO_API_URL}/api/documents/${String(item.__docId)}/`, { suppressLog: true })
                const file = docJson?.file
                if (file) {
                  const url = String(file).startsWith("http") ? String(file) : `${DJANGO_API_URL}${String(file)}`
                  const dataUrl = await fetchBlobToDataUrl(url)
                  updated[i] = { ...item, licensePhoto: dataUrl }
                  try {
                    const cacheKey = `clms_license_photo_${String(item.displayId || item.id)}`
                    localStorage.setItem(cacheKey, dataUrl)
                  } catch {}
                }
              } catch {}
            }
            // Final fallback: if still missing, try localStorage cache
            if (!updated[i].licensePhoto) {
              try {
                const cacheKey = `clms_license_photo_${String(item.displayId || item.id)}`
                const cached = localStorage.getItem(cacheKey)
                if (cached) {
                  updated[i] = { ...item, licensePhoto: cached }
                }
              } catch {}
            }
          }
          setLicenses(updated.map(({ __docId, ...rest }) => rest))
        } catch {}
      } catch (err: any) {
        console.error("[v0] Failed to fetch licenses:", err)
        setError(err.message || "Failed to load licenses")
        toast({
          title: "Error",
          description: "Failed to load licenses",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    migrateCachedAndFetchLicenses()

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'clms_licenses_refresh') {
        // show transient banner and refresh list
        try {
          setNewLicenseBanner(true)
          setTimeout(() => setNewLicenseBanner(false), 5000)
        } catch (e) {
          /* noop */
        }
        migrateCachedAndFetchLicenses()
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage)
    }

    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
    }
  }, [])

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
    const urlToDataUrl = (u: string): Promise<string> => {
      return new Promise((resolve, reject) => {
        try {
          const img = new Image()
          img.crossOrigin = "Anonymous"
          img.src = u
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-emerald-600">Active</Badge>
      case "expired":
        return <Badge variant="destructive">Expired</Badge>
      case "suspended":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
            Suspended
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const handlePayAndRenew = async (license: any) => {
    setPayingId(license.id)
    try {
      const resp = await fetch("/api/payments/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(payAmount), cardNumber: payCard, expiryDate: payExpiry, cvv: payCvv }),
      })
      const json = await resp.json()
      if (!resp.ok || !json?.success) {
        throw new Error(json?.error || "Payment failed")
      }
      try {
        const metadata = {
          license_number: String(license.displayId || license.id),
          license_id: String(license.id),
          transaction_id: String(json?.transactionId || ""),
          purpose: "license_renewal",
        }
        await djangoApiRequest(`${DJANGO_API_URL}/api/payments/`, {
          method: "POST",
          body: JSON.stringify({ amount: Number(payAmount), currency: "ETB", status: "completed", metadata }),
        })
      } catch {}
      try {
        await licensesApi.renew(String(license.id), { note: "Auto-renew after payment" })
      } catch {}
      try {
        const latest = await licensesApi.getDetail(String(license.id))
        const d = latest?.data || {}
        const updated = licenses.map((l) =>
          l.id === license.id
            ? {
                ...l,
                displayId: String(d.registrationNumber || d.licenseNumber || latest.license_number || l.displayId),
                type: d.type || l.type,
                holderName: d.holderName || l.holderName,
                companyName: d.companyName || l.companyName,
                issueDate: d.issueDate || latest.issued_date || l.issueDate,
                expiryDate: d.expiryDate || latest.expiry_date || l.expiryDate,
                status: latest.status || "active",
              }
            : l,
        )
        setLicenses(updated)
      } catch {}
      toast({ title: "Renewed", description: "Payment successful and license renewed." })
      setExpandedPaymentId(null)
      setPayCard("")
      setPayExpiry("")
      setPayCvv("")
    } catch (e: any) {
      toast({ title: "Payment Error", description: e.message || "Payment failed", variant: "destructive" })
    } finally {
      setPayingId(null)
    }
  }

  const handleDownloadCertificate = async (license: any) => {
    setDownloadingId(license.id)
    try {
      const regNo = String(license.displayId ?? license.registrationNumber ?? license.id)
      const verificationUrl = typeof window !== "undefined"
        ? `${window.location.origin}/verify?licenseNumber=${encodeURIComponent(regNo)}`
        : (license.verificationUrl || createVerificationUrl(undefined, regNo))
      const qrPayload = {
        id: regNo,
        registrationNumber: regNo,
        type: String(license.type),
        category: String(license.category || "License"),
        holderName: String(license.holderName || ""),
        companyName: String(license.companyName || ""),
        issueDate: new Date(license.issueDate).toISOString(),
        expiryDate: new Date(license.expiryDate).toISOString(),
        status: String(license.status || "active"),
        verificationUrl
      }
      const finalQrDataUrl = await generateQRDataURL(JSON.stringify(qrPayload), { width: 300 })
      const pdf = await generateLicensePDF({
        id: regNo,
        type: license.type,
        category: license.category,
        holderName: license.holderName,
        companyName: license.companyName,
        registrationNumber: regNo,
        issueDate: license.issueDate,
        expiryDate: license.expiryDate,
        status: license.status,
        verificationUrl,
        licensePhoto: license.licensePhoto,
        qrDataUrl: finalQrDataUrl,
      })
      downloadPDF(pdf, `License-${license.id}.pdf`)
      toast({
        title: "Downloaded",
        description: "License certificate has been downloaded as PDF.",
      })
    } catch (error) {
      console.error("Error downloading certificate:", error)
      toast({
        title: "Error",
        description: "Failed to download certificate.",
        variant: "destructive",
      })
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100">
      <header className="border-b bg-white/90 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div className="leading-tight">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900">My Licenses</h1>
              <p className="text-[11px] sm:text-xs text-slate-600">View and manage your licenses</p>
            </div>
          </div>
          <Button variant="outline" size="sm" asChild className="h-8 px-3 text-xs">
            <Link href="/dashboard">
              <ArrowLeft className="h-3 w-3 mr-1.5" />
              Back
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-6 max-w-5xl">
        {newLicenseBanner && (
          <div className="mb-4 p-2.5 rounded-lg bg-green-50 border border-green-200 text-green-800 text-xs sm:text-sm">
            <strong>New license created from Applications</strong>
            <p>A new license was added from your Applications — the list has been refreshed.</p>
          </div>
        )}
        {isLoading ? (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="px-6 py-10 text-center">
              <Loader2 className="h-10 w-10 text-slate-300 mx-auto mb-4 animate-spin" />
              <p className="text-sm text-slate-500">Loading licenses...</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="px-6 py-10 text-center">
              <p className="text-red-600 font-semibold">{error}</p>
              <Button asChild className="mt-4">
                <Link href="/dashboard">Back to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        ) : licenses.length === 0 ? (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="px-6 py-10 text-center">
              <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-4" />
              <p className="text-sm text-slate-500">No licenses issued yet</p>
              <Button asChild className="mt-4">
                <Link href="/dashboard">Apply for a License</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 max-w-3xl mx-auto">
            {licenses.map((license) => (
              <Card
                key={license.id}
                className="hover:shadow-md transition-shadow rounded-xl border-slate-200"
              >
                <CardHeader className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle className="text-sm sm:text-base font-semibold">
                        {license.type}
                      </CardTitle>
                      <CardDescription className="text-[11px] sm:text-xs">
                        {license.category}
                      </CardDescription>
                    </div>
                    <div className="shrink-0">{getStatusBadge(license.status)}</div>
                  </div>
                </CardHeader>
                <CardContent className="px-5 pb-4 pt-0">
                  <div className="grid gap-3 md:grid-cols-2 mb-3 text-xs sm:text-sm">
                    <div>
                      <p className="text-[11px] text-slate-500">License Number</p>
                      <p className="text-sm font-semibold text-slate-900 break-all">{license.displayId}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Issue Date</p>
                      <p className="text-sm text-slate-900">
                        {new Date(license.issueDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Expiry Date</p>
                      <p className="text-sm text-slate-900">
                        {new Date(license.expiryDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Verification URL</p>
                      <p className="text-[11px] font-mono text-slate-900 break-all">
                        {license.verificationUrl}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" className="h-8 px-3 text-xs" asChild>
                      <Link href={`/dashboard/licenses/${license.id}`}>
                        <QrCode className="h-3 w-3 mr-1.5" />
                        View QR
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 px-3 text-xs"
                      asChild
                    >
                      <Link href={`/dashboard/licenses/${license.id}/payment`}>
                        <Download className="h-3 w-3 mr-1.5" />
                        Certificate
                      </Link>
                    </Button>
                    {String(license.status).toLowerCase() === "expired" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs"
                        onClick={() => setExpandedPaymentId(expandedPaymentId === license.id ? null : license.id)}
                      >
                        <CreditCard className="h-3 w-3 mr-1.5" />
                        Renew
                      </Button>
                    )}
                  </div>
                </CardContent>
                {expandedPaymentId === license.id && (
                  <div className="px-5 pb-4">
                    <div className="border rounded-lg p-4 space-y-3">
                      <p className="text-sm font-medium text-slate-700">Payment Details</p>
                      <Input value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
                      <Input value={payCard} onChange={(e) => setPayCard(e.target.value)} placeholder="4111 1111 1111 1111" />
                      <div className="grid grid-cols-2 gap-3">
                        <Input value={payExpiry} onChange={(e) => setPayExpiry(e.target.value)} placeholder="MM/YY" />
                        <Input value={payCvv} onChange={(e) => setPayCvv(e.target.value)} placeholder="123" />
                      </div>
                      <div>
                        <Button size="sm" onClick={() => handlePayAndRenew(license)} disabled={payingId === license.id}>
                          <CreditCard className="h-3 w-3 mr-1.5" />
                          {payingId === license.id ? "Processing..." : "Pay and Renew"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
