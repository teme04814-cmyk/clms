"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Building2, ArrowLeft, CheckCircle, XCircle, FileText, Download, MessageSquare } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateApplicationPDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { requestApplicationInfo, downloadFile, viewDocument } from "@/lib/button-actions"
import { applicationsApi, documentsApi } from "@/lib/api/django-client"
import { DJANGO_API_URL, djangoApiRequest, getTokens, NEXT_PUBLIC_USE_PROXY } from "@/lib/config/django-api"
import JSZip from "jszip"

export default function ApplicationReview() {
  const { toast } = useToast()
  const routeParams = useParams() as { id?: string }
  const id = String(routeParams?.id ?? "")
  const [status, setStatus] = useState("pending")
  const [comments, setComments] = useState("")
  const [reviewNotes, setReviewNotes] = useState("")
  const [isDownloading, setIsDownloading] = useState(false)
  const [isApproving, setIsApproving] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isRequestingInfo, setIsRequestingInfo] = useState(false)
  const [appDetail, setAppDetail] = useState<any | null>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        if (!id) return
        const app = await applicationsApi.getDetail(id)
        setAppDetail(app)
        setStatus(app.status || "pending")
        const docs = (app?.data?.documents) || {}
        const t = app?.license_type
        let docId: any = null
        if (t === "contractor") docId = docs.profilePhoto || docs.applicantPhoto || null
        else if (t === "professional") docId = docs.professionalPhoto || null
        else if (t === "import_export") docId = docs.companyRepresentativePhoto || docs.companyPhoto || null
        if (docId) {
          try {
            const doc = await djangoApiRequest(`${DJANGO_API_URL}/api/documents/${docId}/`)
            const file = doc?.file
            if (file) {
              const url = String(file).startsWith("http") ? String(file) : `${DJANGO_API_URL}${String(file)}`
              setPhotoPreviewUrl(url)
            }
          } catch (e) { /* ignore */ }
        }
      } catch (e) {
        toast({ title: "Error", description: "Failed to load application", variant: "destructive" })
      }
    }
    load()
  }, [id, toast])

  const application = (() => {
    const typeLabel = (t: string) => {
      switch (t) {
        case "contractor":
          return "Contractor License"
        case "professional":
          return "Professional License"
        case "import_export":
          return "Import/Export Permit"
        case "partnership":
          return "Partnership Registration"
        default:
          return t || "License Application"
      }
    }
    const dataObj = (appDetail?.data as any) || {}
    const applicantName =
      dataObj.applicantName ||
      dataObj.fullName ||
      appDetail?.applicant ||
      "N/A"
    const companyName =
      dataObj.companyName ||
      dataObj.company_name ||
      "N/A"
    const submittedDate = appDetail?.created_at || appDetail?.updated_at || new Date().toISOString()
    const details = {
      licenseType: dataObj.licenseType || typeLabel(appDetail?.license_type || ""),
      businessType: dataObj.businessType || dataObj.business_type || "N/A",
      registrationNumber: dataObj.registrationNumber || dataObj.registration_number || "N/A",
      taxId: dataObj.taxId || dataObj.tax_id || "N/A",
      yearsInBusiness: dataObj.yearsInBusiness || dataObj.years_in_business || "N/A",
      workScopes: Array.isArray(dataObj.workScopes) ? dataObj.workScopes : (Array.isArray(dataObj.work_scopes) ? dataObj.work_scopes : []),
      previousProjects: dataObj.previousProjects || dataObj.previous_projects || "",
      insuranceProvider: dataObj.insuranceProvider || dataObj.insurance_provider || "",
      insurancePolicy: dataObj.insurancePolicy || dataObj.insurance_policy || "",
    }
    const docsObj = (dataObj.documents as any) || {}
    const appIsApproved = String(appDetail?.status || status || "").toLowerCase() === "approved"
    const documents = Object.keys(docsObj)
      .filter((k) => !k.endsWith("_name") && !k.endsWith("_url"))
      .map((key) => {
        const idOrUrl = docsObj[key]
        const nameKey = `${key}_name`
        const urlKey = `${key}_url`
        const verifiedKey = `${key}_verified`
        const name = docsObj[nameKey] || key
        const url = docsObj[urlKey]
        let statusVal: "verified" | "pending" = "pending"
        const rawVerified = docsObj[verifiedKey]
        if (rawVerified === true || rawVerified === "true" || rawVerified === "verified" || rawVerified === "approved") {
          statusVal = "verified"
        } else if (appIsApproved) {
          statusVal = "verified"
        }
        return { name: String(name), status: statusVal, id: idOrUrl, url }
      })
    return {
      id: id,
      type: typeLabel(appDetail?.license_type || ""),
      applicantName: String(applicantName),
      companyName: String(companyName),
      email: String(dataObj.email || appDetail?.email || ""),
      phone: String(dataObj.phone || appDetail?.phone || ""),
      submittedDate: String(submittedDate),
      status: String(appDetail?.status || status || "pending"),
      priority: "medium",
      details,
      documents,
    }
  })()

  const handleApprove = async () => {
    setIsApproving(true)
    try {
      // Use backend approve action so that a License is created for this application.
      await applicationsApi.approve(id)

      toast({
        title: "Application Approved",
        description: `Application ${id} has been approved successfully.`,
      })
      setStatus("approved")
    } catch (error) {
      console.error("[v0] Error approving application:", error)
      toast({
        title: "Error",
        description: "Failed to approve application.",
        variant: "destructive",
      })
    } finally {
      setIsApproving(false)
    }
  }

  const handleReject = async () => {
    if (!comments.trim()) {
      toast({
        title: "Comments Required",
        description: "Please provide rejection comments before rejecting.",
        variant: "destructive",
      })
      return
    }

    setIsRejecting(true)
    try {
      await applicationsApi.reject(id, comments)

      toast({
        title: "Application Rejected",
        description: `Application ${id} has been rejected.`,
        variant: "destructive",
      })
      setStatus("rejected")
    } catch (error) {
      console.error("[v0] Error rejecting application:", error)
      toast({
        title: "Error",
        description: "Failed to reject application.",
        variant: "destructive",
      })
    } finally {
      setIsRejecting(false)
    }
  }

  const handleRequestInfo = async () => {
    if (!comments.trim()) {
      toast({
        title: "Details Required",
        description: "Please provide information request details before sending.",
        variant: "destructive",
      })
      return
    }

    setIsRequestingInfo(true)
    try {
      const result = await requestApplicationInfo(id, comments, reviewNotes)
      if (result.success) {
        toast({
          title: "Information Requested",
          description: result.message,
        })
        setComments("")
        setReviewNotes("")
      } else {
        toast({
          title: "Error",
          description: result.message,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Request info error:", error)
      toast({
        title: "Error",
        description: "Failed to request information.",
        variant: "destructive",
      })
    } finally {
      setIsRequestingInfo(false)
    }
  }

  const handleDownloadAllDocuments = async () => {
    setIsDownloading(true)
    try {
      if (!id) throw new Error("Missing application id")
      const docsObj = (appDetail?.data?.documents as any) || {}
      const docKeys = Object.keys(docsObj).filter((k) => !k.endsWith("_name") && !k.endsWith("_url"))
      if (docKeys.length === 0) throw new Error("No documents to download")
      const zip = new JSZip()
      for (const key of docKeys) {
        const idOrUrl = docsObj[key]
        const name = String(docsObj[`${key}_name`] || key)
        let fileUrl: string | null = null
        if (docsObj[`${key}_url`]) {
          const u = String(docsObj[`${key}_url`])
          fileUrl = u.startsWith("http") ? u : `${DJANGO_API_URL}${u}`
        } else if (idOrUrl) {
          const meta = await djangoApiRequest(`${DJANGO_API_URL}/api/documents/${String(idOrUrl)}/`, { suppressLog: true })
          const f = meta?.file
          if (f) fileUrl = String(f).startsWith("http") ? String(f) : `${DJANGO_API_URL}${String(f)}`
        }
        if (!fileUrl) continue
        let target = fileUrl
        try {
          if (typeof window !== "undefined" && NEXT_PUBLIC_USE_PROXY && target.startsWith(DJANGO_API_URL)) {
            target = target.replace(DJANGO_API_URL, "")
          }
        } catch {}
        const tokens = getTokens()
        const headers: Record<string, string> = {}
        if (tokens?.access) headers["Authorization"] = `Bearer ${tokens.access}`
        const resp = await fetch(target, { headers })
        if (!resp.ok) continue
        const blob = await resp.blob()
        const arrayBuf = await blob.arrayBuffer()
        zip.file(name, arrayBuf)
      }
      const out = await zip.generateAsync({ type: "blob" })
      const url = window.URL.createObjectURL(out)
      const link = document.createElement("a")
      link.href = url
      link.download = `application-${id}-documents.zip`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast({ title: "Download started", description: "Downloading all documents as ZIP" })
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Failed to download documents", variant: "destructive" })
    } finally {
      setIsDownloading(false)
    }
  }

  const photoKeyForType = (t?: string) => {
    if (t === "professional") return "professionalPhoto"
    if (t === "import_export") return "companyRepresentativePhoto"
    return "profilePhoto"
  }

  const handleAdminPhotoUpload = async (file: File) => {
    if (!appDetail) return
    setIsUploadingPhoto(true)
    try {
      const key = photoKeyForType(appDetail.license_type)
      const uploaded = await documentsApi.upload(file, { type: key, originalName: file.name })
      const docs = (appDetail.data?.documents) || {}
      const newDocs = {
        ...docs,
        [key]: uploaded.id,
        [`${key}_name`]: file.name,
        [`${key}_url`]: uploaded.file,
      }
      const newData = { ...(appDetail.data || {}), documents: newDocs }
      const updated = await applicationsApi.update(String(appDetail.id), { data: newData })
      setAppDetail(updated)
      const fileUrl = uploaded.file ? (String(uploaded.file).startsWith("http") ? uploaded.file : `${DJANGO_API_URL}${uploaded.file}`) : null
      if (fileUrl) setPhotoPreviewUrl(fileUrl)
      toast({ title: "Photo Updated", description: "Applicant photo set for license." })
    } catch (e) {
      toast({ title: "Upload Failed", description: "Could not upload photo.", variant: "destructive" })
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const handleDownloadApplicationPDF = async () => {
    setIsDownloading(true)
    try {
      const pdf = await generateApplicationPDF(application)
      downloadPDF(pdf, `Application-${application.id}.pdf`)
      toast({
        title: "Downloaded",
        description: "Application report has been downloaded as PDF.",
      })
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast({
        title: "Error",
        description: "Failed to download application.",
        variant: "destructive",
      })
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Review Application</h1>
                <p className="text-sm text-slate-600">{id}</p>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link href="/admin/applications">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Applications
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {appDetail && (
              <Card>
                <CardHeader>
                  <CardTitle>Applicant Photo</CardTitle>
                  <CardDescription>Preview and optionally replace the photo used on the license</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start gap-4">
                    <div className="w-32 h-40 rounded border bg-muted flex items-center justify-center overflow-hidden">
                      {photoPreviewUrl ? (
                        <img src={photoPreviewUrl} alt="Applicant photo" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs text-muted-foreground">No photo</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm mb-2">
                        <span className="text-muted-foreground">License Type:</span>{" "}
                        <span className="font-medium">{appDetail.license_type}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id="admin-photo-file"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) handleAdminPhotoUpload(f)
                          }}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => document.getElementById("admin-photo-file")?.click()}
                          disabled={isUploadingPhoto}
                        >
                          {isUploadingPhoto ? "Uploading..." : (photoPreviewUrl ? "Replace Photo" : "Upload Photo")}
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleApprove}
                          disabled={status === "approved" || isApproving}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          {isApproving ? "Approving..." : "Approve and Attach"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Application Details</CardTitle>
                    <CardDescription>Review all application information</CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
                    {application.status.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Application Type:</span>
                    <span className="text-slate-900">{application.type}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Applicant Name:</span>
                    <span className="text-slate-900">{application.applicantName}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Company Name:</span>
                    <span className="text-slate-900">{application.companyName}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Email:</span>
                    <span className="text-slate-900">{application.email}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Phone:</span>
                    <span className="text-slate-900">{application.phone}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="font-medium text-slate-700">Submitted Date:</span>
                    <span className="text-slate-900">{new Date(application.submittedDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>License Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium text-slate-700">License Type:</span>
                  <span className="text-slate-900">{application.details.licenseType}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium text-slate-700">Business Type:</span>
                  <span className="text-slate-900">{application.details.businessType}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium text-slate-700">Registration Number:</span>
                  <span className="text-slate-900">{application.details.registrationNumber}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium text-slate-700">Tax ID:</span>
                  <span className="text-slate-900">{application.details.taxId}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium text-slate-700">Years in Business:</span>
                  <span className="text-slate-900">{application.details.yearsInBusiness}</span>
                </div>
                <div className="py-2 border-b">
                  <span className="font-medium text-slate-700">Work Scopes:</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {application.details.workScopes.map((scope: string, index: number) => (
                      <Badge key={index} variant="secondary">
                        {scope}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Submitted Documents</CardTitle>
                <CardDescription>Review and verify all uploaded documents</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mb-4">
                  {application.documents.map((doc: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-slate-500" />
                        <div>
                          <p className="font-medium text-slate-900">{doc.name}</p>
                          <p className="text-sm text-slate-500">
                            {doc.status === "verified" ? (
                              <span className="text-emerald-600 flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Verified
                              </span>
                            ) : (
                              <span className="text-amber-600">Pending Review</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            let fileUrl: string | null = null
                            if (doc.url) {
                              const u = String(doc.url)
                              fileUrl = u.startsWith("http") ? u : `${DJANGO_API_URL}${u}`
                            } else if (doc.id) {
                              const d = await djangoApiRequest(`${DJANGO_API_URL}/api/documents/${String(doc.id)}/`, { suppressLog: true })
                              const f = d?.file
                              if (f) fileUrl = String(f).startsWith("http") ? String(f) : `${DJANGO_API_URL}${String(f)}`
                            }
                            if (!fileUrl) {
                              toast({ title: "Not Available", description: "File URL is not available", variant: "destructive" })
                              return
                            }
                            let target = fileUrl
                            try {
                              if (typeof window !== "undefined" && NEXT_PUBLIC_USE_PROXY && target.startsWith(DJANGO_API_URL)) {
                                target = target.replace(DJANGO_API_URL, "")
                              }
                            } catch {}
                            const tokens = getTokens()
                            const headers: Record<string, string> = {}
                            if (tokens?.access) headers["Authorization"] = `Bearer ${tokens.access}`
                            const resp = await fetch(target, { headers })
                            if (!resp.ok) throw new Error(`Fetch failed: ${resp.status}`)
                            const blob = await resp.blob()
                            const url = window.URL.createObjectURL(blob)
                            window.open(url, "_blank")
                            setTimeout(() => window.URL.revokeObjectURL(url), 60_000)
                            toast({ title: "Opened", description: `${doc.name} opened in a new tab` })
                          } catch (e: any) {
                            toast({ title: "Error", description: e?.message || "Failed to open document", variant: "destructive" })
                          }
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={handleDownloadApplicationPDF}
                  disabled={isDownloading}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isDownloading ? "Generating..." : "Download Full Application PDF"}
                </Button>
                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={handleDownloadAllDocuments}
                  disabled={isDownloading}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isDownloading ? "Preparing..." : "Download All Documents (ZIP)"}
                </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Review Actions</CardTitle>
                <CardDescription>Approve, reject, or request more information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="review-notes">Review Notes</Label>
                  <Textarea
                    id="review-notes"
                    placeholder="Add internal review notes..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comments">Comments to Applicant</Label>
                  <Textarea
                    id="comments"
                    placeholder="Comments or feedback for the applicant..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleApprove}
                    disabled={status === "approved" || isApproving}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {isApproving ? "Approving..." : "Approve Application"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={handleReject}
                    disabled={status === "rejected" || isRejecting}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    {isRejecting ? "Rejecting..." : "Reject Application"}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full bg-transparent" 
                    onClick={handleRequestInfo}
                    disabled={isRequestingInfo}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    {isRequestingInfo ? "Sending Request..." : "Request Information"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Application Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-2 w-2 rounded-full bg-blue-600"></div>
                      <div className="h-full w-px bg-slate-200"></div>
                    </div>
                    <div className="pb-4">
                      <p className="font-medium text-slate-900">Application Submitted</p>
                      <p className="text-sm text-slate-500">Jan 15, 2024 10:30 AM</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-2 w-2 rounded-full bg-blue-600"></div>
                      <div className="h-full w-px bg-slate-200"></div>
                    </div>
                    <div className="pb-4">
                      <p className="font-medium text-slate-900">Documents Verified</p>
                      <p className="text-sm text-slate-500">Jan 15, 2024 2:15 PM</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-2 w-2 rounded-full bg-slate-300"></div>
                    </div>
                    <div>
                      <p className="font-medium text-slate-500">Awaiting Review</p>
                      <p className="text-sm text-slate-400">Pending</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
