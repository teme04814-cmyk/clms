"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Handshake, Plus, Eye, ArrowLeft, Download } from "lucide-react"
import { partnershipsApi } from "@/lib/api/django-client"
import { applicationsApi } from "@/lib/api/django-client"
import { useAuth } from "@/lib/auth/auth-context"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { generatePartnershipCertificatePDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { generateQRDataURL, createVerificationUrl } from "@/lib/qr/qr-utils"

export default function PartnershipsPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [downloadingId, setDownloadingId] = useState<string | number | null>(null)
  const { toast } = useToast()
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    const load = async () => {
      try {
        const [activeRaw, appsRaw] = await Promise.all([
          partnershipsApi.active(),
          applicationsApi.list(),
        ])
        const activeArr = Array.isArray(activeRaw)
          ? activeRaw
          : Array.isArray((activeRaw as any)?.results)
            ? (activeRaw as any).results
            : []
        const appsArr = Array.isArray(appsRaw) ? appsRaw : []
        const partnershipApps = appsArr.filter((a: any) => (a.license_type || a.type) === "partnership")
        const mappedApps = partnershipApps.map((a: any) => {
          const d = a.data || {}
          return {
            id: a.id,
            status: String(a.status || "pending"),
            created_at: a.created_at || a.updated_at || new Date().toISOString(),
            end_date: d.endDate || null,
            certificate_number: null,
            main_contractor_name: d.partnershipName || d.mainContractor || "",
            partner_company_name: (Array.isArray(d.partners) && d.partners.length > 0 && (d.partners[0].companyName || d.partners[0].name)) || "",
            partnership_type: d.partnershipType || a.subtype || "Partnership",
            partners_list: Array.isArray(d.partners) ? d.partners : [],
          }
        })
        setItems([...mappedApps, ...activeArr])
      } catch (e) {
        console.error("[v0] Load partnerships failed:", e)
      } finally {
        setLoading(false)
      }
    }
    if (isLoading) return
    if (!isAuthenticated) {
      setLoading(false)
      try {
        toast({ title: "Sign In Required", description: "Please log in to view partnerships.", variant: "destructive" })
      } catch {}
      router.push("/auth/login")
      return
    }
    load()
  }, [isAuthenticated, isLoading, router])

  const formatDate = (d: any) => {
    try {
      if (!d) return "—"
      const dt = typeof d === "string" ? new Date(d) : d
      if (!dt || isNaN(dt.getTime())) return String(d)
      return dt.toLocaleDateString()
    } catch { return "—" }
  }
  const formatPercent = (v: any) => {
    try {
      if (v === null || v === undefined) return "—"
      const num = typeof v === "string" ? parseFloat(v) : Number(v)
      if (isNaN(num)) return String(v)
      return `${num}%`
    } catch { return "—" }
  }
  const getVerificationUrl = (p: any) => {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    const idYear = new Date(p.created_at || Date.now()).getFullYear()
    const fallbackReg = `PR-${idYear}-${String(p.id).padStart(6, "0")}`
    const reg = p.certificate_number || fallbackReg
    return createVerificationUrl(baseUrl, reg, reg)
  }
  const getRegistrationNumber = (p: any) => {
    const year = new Date(p.created_at || Date.now()).getFullYear()
    return p.certificate_number || `PR-${year}-${String(p.id).padStart(6, "0")}`
  }
  const normalizeStatus = (s: any) => String(s || "").toLowerCase()
  const getCardClasses = (statusRaw: string) => {
    const status = normalizeStatus(statusRaw)
    const base = "transition-shadow rounded-xl border"
    if (status === "approved" || status === "active") return `${base} border-emerald-200 bg-emerald-50 hover:shadow-lg`
    if (status === "rejected") return `${base} border-red-200 bg-red-50`
    if (status === "correction requested") return `${base} border-amber-200 bg-amber-50`
    return `${base} border-slate-200 bg-white hover:shadow-md`
  }

  const handleDownloadCertificate = async (p: any) => {
    const status = normalizeStatus(p.status)
    if (!(status === "approved" || status === "active")) {
      toast({ title: "Not Available", description: "Certificates are only available for active partnerships.", variant: "destructive" })
      return
    }
    setDownloadingId(p.id)
    try {
      const year = new Date(p.created_at || Date.now()).getFullYear()
      const registrationNumber = `PR-${year}-${String(p.id).padStart(6, "0")}`
      const issueDate = p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString()
      const expiryDate = p.end_date ? new Date(p.end_date).toISOString() : new Date(new Date(issueDate).setFullYear(new Date(issueDate).getFullYear() + 1)).toISOString()
      const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
      const verificationUrl = createVerificationUrl(baseUrl, registrationNumber, registrationNumber)
      const ownershipMain = (() => {
        const raw = p.ownership_main ?? p.ownershipMain
        const num = typeof raw === "string" ? parseFloat(raw) : Number(raw)
        return isNaN(num) ? 50 : Math.max(0, Math.min(100, Math.round(num)))
      })()
      const ownershipPartner = (() => {
        const raw = p.ownership_partner ?? p.ownershipPartner
        const num = typeof raw === "string" ? parseFloat(raw) : Number(raw)
        const fallback = 100 - ownershipMain
        return isNaN(num) ? fallback : Math.max(0, Math.min(100, Math.round(num)))
      })()
      const qrPayload = {
        schema: "clms-partnership-v1",
        partnershipId: String(p.id),
        certificateNo: registrationNumber,
        type: String(p.partnership_type || "Partnership"),
        mainName: String(p.main_contractor_name || ""),
        mainLicense: String(p.main_license || p.main_license_no || ""),
        partnerName: String(p.partner_company_name || ""),
        partnerLicense: String(p.partner_license || p.partner_license_no || ""),
        partners: (Array.isArray(p.partners_list) ? p.partners_list : [])
          .map((x: any) => ({
            name: String(x.companyName || x.name || ""),
            license: String(x.licenseNumber || x.license || ""),
            ownership: (() => {
              const raw = x.ownership ?? x.share
              const num = typeof raw === "string" ? parseFloat(raw) : Number(raw)
              return isNaN(num) ? undefined : Math.max(0, Math.min(100, Math.round(num)))
            })(),
          }))
          .filter((x: any) => x.name),
        ownershipMain,
        ownershipPartner,
        startDate: issueDate,
        endDate: expiryDate,
        status: status === "approved" ? "Approved" : "Pending",
        verificationUrl,
        purpose: String(p.authorized_for || p.purpose || ""),
        officerName: String(p.officer_name || p.approver_name || ""),
      }
      let token: string | null = null
      try {
        const res = await fetch("/api/qr/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(qrPayload),
        })
        if (res.ok) {
          const data = await res.json()
          token = String(data.token || "")
        }
      } catch {}
      const qrJson = token
        ? { schema: "clms-partnership-jwt-v1", token, verificationUrl }
        : qrPayload
      const qrDataUrl = await generateQRDataURL(JSON.stringify(qrJson), { width: 300 })
      const pdf = await generatePartnershipCertificatePDF({
        partnershipId: String(p.id),
        certificateNo: registrationNumber,
        type: String(p.partnership_type || "Partnership"),
        mainName: String(p.main_contractor_name || ""),
        mainLicense: String(p.main_license || p.main_license_no || ""),
        partnerName: String(p.partner_company_name || ""),
        partnerLicense: String(p.partner_license || p.partner_license_no || ""),
        partners: (Array.isArray(p.partners_list) ? p.partners_list : [])
          .map((x: any) => ({
            name: String(x.companyName || x.name || ""),
            license: String(x.licenseNumber || x.license || ""),
            ownership: (() => {
              const raw = x.ownership ?? x.share
              const num = typeof raw === "string" ? parseFloat(raw) : Number(raw)
              return isNaN(num) ? undefined : Math.max(0, Math.min(100, Math.round(num)))
            })(),
          }))
          .filter((x: any) => x.name),
        ownershipMain,
        ownershipPartner,
        startDate: issueDate,
        endDate: expiryDate,
        status: (status === "approved" ? "Approved" : "Pending"),
        qrImageUrl: qrDataUrl,
        verificationUrl,
        purpose: String(p.authorized_for || p.purpose || "Major Construction Projects, Import of Machinery, Project Vehicles Registration"),
        officerName: String(p.officer_name || p.approver_name || ""),
      })
      downloadPDF(pdf, `Partnership-${registrationNumber}.pdf`)
      toast({ title: "Downloaded", description: "Partnership certificate has been downloaded." })
    } catch (error) {
      console.error("Error downloading partnership certificate:", error)
      toast({ title: "Error", description: "Failed to download certificate.", variant: "destructive" })
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Handshake className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Partnerships</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/partnerships/register">
              <Plus className="w-4 h-4 mr-2" />
              Register Partnership
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No partnerships yet. Create one to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((p) => (
            <Card key={p.id} className={getCardClasses(String(p.status || ""))}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{p.main_contractor_name && p.partner_company_name ? `${p.main_contractor_name} — ${p.partner_company_name}` : "—"}</CardTitle>
                    <CardDescription>
                      Partnership ID: {p.id} • Certificate: {p.certificate_number || "—"} • Registered {formatDate(p.created_at)}
                    </CardDescription>
                  </div>
                  {(() => {
                    const status = normalizeStatus(p.status)
                    if (status === 'approved' || status === 'active') {
                      return <Badge className="bg-green-500/90 text-white hover:bg-green-600">Active</Badge>
                    }
                    if (status === 'pending' || status === 'awaiting partner approval') {
                      return <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20">Pending</Badge>
                    }
                    if (status === 'rejected' || status === 'correction requested') {
                      return <Badge variant="destructive">Rejected</Badge>
                    }
                    return <Badge variant="outline">{String(p.status || '')}</Badge>
                  })()}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-8 mb-6">
                  <div>
                    <p className="text-sm text-muted-foreground">License Number</p>
                    <p className="text-xl font-semibold text-foreground">{getRegistrationNumber(p)}</p>
                    <div className="mt-6">
                      <p className="text-sm text-muted-foreground">Expiry Date</p>
                      <p className="text-lg font-medium text-foreground">{formatDate(p.end_date)}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Issue Date</p>
                    <p className="text-lg font-medium text-foreground">{formatDate(p.created_at)}</p>
                    <div className="mt-6">
                      <p className="text-sm text-muted-foreground">Verification URL</p>
                      <p className="text-xs font-mono text-foreground break-all">{getVerificationUrl(p)}</p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="gap-2">
                        <Handshake className="w-4 h-4" />
                        View QR
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Verification QR</DialogTitle>
                      </DialogHeader>
                      {(() => {
                        const year = new Date(p.created_at || Date.now()).getFullYear()
                        const registrationNumber = `PR-${year}-${String(p.id).padStart(6, "0")}`
                        const issueDate = p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString()
                        const expiryDate = p.end_date ? new Date(p.end_date).toISOString() : new Date(new Date(issueDate).setFullYear(new Date(issueDate).getFullYear() + 1)).toISOString()
                        const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
                        const verificationUrl = createVerificationUrl(baseUrl, registrationNumber, registrationNumber)
                        const payload = {
                          id: String(p.id),
                          registrationNumber,
                          type: String(p.partnership_type || "Partnership"),
                          category: "Partnership",
                          holderName: String(p.main_contractor_name || ""),
                          companyName: String(p.partner_company_name || ""),
                          issueDate,
                          expiryDate,
                          status: normalizeStatus(p.status) === "approved" ? "Active" : "Pending",
                          verificationUrl
                        }
                        return <QRPreview url={JSON.stringify(payload)} />
                      })()}
                    </DialogContent>
                  </Dialog>
                  {(() => {
                    const status = normalizeStatus(p.status)
                    return (status === "approved" || status === "active")
                  })() && (
                    <Button
                      variant="outline"
                      className="gap-2"
                      onClick={() => handleDownloadCertificate(p)}
                      disabled={downloadingId === p.id}
                    >
                      <Download className="w-4 h-4" />
                      {downloadingId === p.id ? "Downloading..." : "Certificate"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function QRPreview({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const d = await generateQRDataURL(url, { width: 340 })
        if (mounted) setDataUrl(d)
      } catch {}
    })()
    return () => { mounted = false }
  }, [url])
  return (
    <div className="flex items-center justify-center p-4">
      {dataUrl ? <img src={dataUrl} alt="QR" className="w-56 h-56" /> : <span className="text-sm text-muted-foreground">Generating QR...</span>}
    </div>
  )
}
