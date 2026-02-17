"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, ArrowLeft, Download, Loader2, Calendar, User, FileText, CheckCircle2, XCircle, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { applicationsApi, licensesApi } from "@/lib/api/django-client"
import { generateLicensePDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { generateQRDataURL, createVerificationUrl } from "@/lib/qr/qr-utils"
import { getAppLicenseMapping, removeAppLicenseMapping } from '@/lib/storage/licenses-cache'

export default function ApplicationDetail() {
  const params = useParams<{ id: string }>()
  const id = params?.id
  const router = useRouter()
  const { toast } = useToast()
  const [application, setApplication] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)

  useEffect(() => {
    const loadApplication = async () => {
      if (!id) return
      try {
        setIsLoading(true)
        const data = await applicationsApi.getDetail(id)
        setApplication(data)
      } catch (error) {
        console.error("[v0] Application load error:", error)
        toast({
          title: "Error",
          description: "Failed to load application details",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadApplication()
  }, [id, toast])

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" /> Approved</Badge>
      case "rejected":
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>
      case "pending":
      default:
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>
    }
  }

  const getTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      contractor: "Contractor License",
      professional: "Professional License",
      import_export: "Import/Export License",
      partnership: "Partnership Registration",
      vehicle: "Vehicle Registration",
    }
    return types[type] || type
  }

  const handleDownloadLicense = async () => {
    if (!application || application.status !== "approved") {
      toast({
        title: "Not Available",
        description: "License downloads are only available for approved applications.",
        variant: "destructive",
      })
      return
    }

    setIsDownloading(true)
    try {
      const app = application
      const data = app.data || {}
      const holderName = data.applicantName || data.fullName || app.applicant || "-"
      const companyName = data.companyName || data.company_name || "N/A"
      const appYear = new Date(app.submittedAt || app.created_at || Date.now()).getFullYear()
      const fallbackLicenseNumber = `LIC-${appYear}-${String(app.id).padStart(6, '0')}`
      const licenseNumber = data.registrationNumber || data.licenseNumber || fallbackLicenseNumber
      
      const issueDate = data.issueDate || app.submittedAt || app.created_at || new Date().toISOString()
      const expiryDate = data.expiryDate || new Date(new Date(issueDate).setFullYear(new Date(issueDate).getFullYear() + 1)).toISOString()

      // Build verification URL and QR code
      const verificationUrl = createVerificationUrl(undefined, app.id ? String(app.id) : licenseNumber, licenseNumber)
      
      const qrContent = {
        id: fallbackLicenseNumber,
        type: getTypeLabel(app.license_type || app.type),
        category: "License",
        holderName,
        companyName,
        registrationNumber: licenseNumber,
        issueDate: new Date(issueDate).toISOString(),
        expiryDate: new Date(expiryDate).toISOString(),
        status: "Active",
        verificationUrl
      }

      const qrDataUrl = await generateQRDataURL(JSON.stringify(qrContent))

      const licensePayload = {
        ...qrContent,
        qrDataUrl,
      }

      // Try server-side download if we have a mapped backend license id
      const mappedBackendId = getAppLicenseMapping(app.id)
      
      if (mappedBackendId && app.status === 'approved') {
        try {
          const resp = await licensesApi.download(String(mappedBackendId))
          const licenseData = resp.license ?? resp
          
          // Ensure we use the correct registration number for the QR code
          const finalRegNum = licenseData.data?.registrationNumber ?? licensePayload.registrationNumber
          // Force regeneration of verification URL and QR code to ensure consistency
          const finalVerificationUrl = createVerificationUrl(undefined, licenseData.id ? String(licenseData.id) : finalRegNum, finalRegNum)
          
          const finalQrContent = {
            id: licenseData.id ?? licensePayload.id,
            registrationNumber: finalRegNum,
            type: licenseData.license_type ?? licensePayload.type,
            category: 'License',
            holderName: licenseData.data?.holderName ?? licensePayload.holderName,
            companyName: licenseData.data?.companyName ?? licensePayload.companyName,
            issueDate: licenseData.issued_date ?? licenseData.data?.issueDate ?? licensePayload.issueDate,
            expiryDate: licenseData.expiry_date ?? licenseData.data?.expiryDate ?? licensePayload.expiryDate,
            status: licenseData.status ?? licensePayload.status,
            verificationUrl: finalVerificationUrl
          }
          
          const finalQrDataUrl = await generateQRDataURL(JSON.stringify(finalQrContent))

          const payloadFromServer = {
            ...finalQrContent,
            qrDataUrl: finalQrDataUrl,
          }

          const pdf = await generateLicensePDF(payloadFromServer)
          downloadPDF(pdf, `License-${payloadFromServer.registrationNumber}.pdf`)
          toast({ title: "Downloaded", description: "License certificate downloaded." })
          setIsDownloading(false)
          return
        } catch (err: any) {
          console.warn('[v0] Server download failed, using client-side PDF generation', err?.status || err?.message || err)
          
          if (err?.status === 403 || err?.status === 404 || (err?.message && String(err.message).includes('Not permitted'))) {
            removeAppLicenseMapping(app.id)
          }
        }
      }

      const pdf = await generateLicensePDF(licensePayload)
      downloadPDF(pdf, `License-${licensePayload.registrationNumber}.pdf`)
      toast({ title: "Downloaded", description: "License certificate downloaded." })
    } catch (error) {
      console.error("Error downloading:", error)
      toast({
        title: "Error",
        description: "Failed to download application.",
        variant: "destructive",
      })
    } finally {
      setIsDownloading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  if (!application) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <h1 className="text-2xl font-bold">Application Not Found</h1>
        <Button onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Go Back
        </Button>
      </div>
    )
  }

  const data = application.data || {}

  return (
    <div className="container py-10 mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Application Details</h1>
        </div>
        <div className="flex gap-2">
          {application.status === 'approved' && (
            <Button onClick={handleDownloadLicense} disabled={isDownloading}>
              {isDownloading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Download License
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
            <CardDescription>Basic application information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">ID</span>
              <span>{application.id}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">Type</span>
              <span>{getTypeLabel(application.license_type || application.type)}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">Status</span>
              <span>{getStatusBadge(application.status)}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">Submitted</span>
              <span>{new Date(application.created_at || application.submittedAt).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Applicant Information</CardTitle>
            <CardDescription>Details about the applicant</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">Applicant</span>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span>{data.applicantName || data.fullName || application.applicant || "N/A"}</span>
              </div>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">Company</span>
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-muted-foreground" />
                <span>{data.companyName || data.company_name || "N/A"}</span>
              </div>
            </div>
            {data.email && (
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-muted-foreground">Email</span>
                <span>{data.email}</span>
              </div>
            )}
            {data.phone && (
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-muted-foreground">Phone</span>
                <span>{data.phone}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dynamic Data Section based on Application Data */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Application Data</CardTitle>
            <CardDescription>Submitted form data</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {Object.entries(data).map(([key, value]) => {
                // Skip complex objects or already displayed fields
                if (typeof value === 'object' || ['applicantName', 'fullName', 'companyName', 'company_name', 'email', 'phone'].includes(key)) return null
                const label = key.replace(/([A-Z])/g, ' $1').trim()
                const strVal = String(value || '')
                const isPhotoKey = /photo|image|picture|avatar|license_photo|licensePhoto/i.test(key)
                const isImageUrl = /^data:image\//i.test(strVal) || /^https?:\/\/.+\.(png|jpg|jpeg|gif|webp)$/i.test(strVal)
                if (isPhotoKey && isImageUrl) {
                  return (
                    <div key={key} className="flex flex-col gap-2 p-3 border rounded-md">
                      <span className="text-xs font-medium text-muted-foreground uppercase">{label}</span>
                      <img
                        src={strVal}
                        alt="Application Photo"
                        className="w-44 h-52 object-cover border rounded-md bg-white"
                      />
                    </div>
                  )
                }
                const displayVal = strVal.length > 120 ? `${strVal.slice(0, 120)}…` : strVal
                return (
                  <div key={key} className="flex flex-col gap-1 p-3 border rounded-md">
                    <span className="text-xs font-medium text-muted-foreground uppercase">{label}</span>
                    <span className="text-sm font-medium break-all">{displayVal}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
