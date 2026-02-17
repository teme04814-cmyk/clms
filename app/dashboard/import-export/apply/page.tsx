"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Package, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { ImportExportStep1 } from "@/components/licenses/import-export/step1-company"
import { ImportExportStep2 } from "@/components/licenses/import-export/step2-permit-details"
import { ImportExportStep3 } from "@/components/licenses/import-export/step3-items"
import { ImportExportStep4 } from "@/components/licenses/import-export/step4-documents"
import { ImportExportStep5 } from "@/components/licenses/import-export/step5-review"
import { applicationsApi, documentsApi } from "@/lib/api/django-client"

type ImportExportFormData = {
  companyName: string
  registrationNumber: string
  taxId: string
  address: string
  contactPerson: string
  email: string
  phone: string
  permitType: string
  duration: string
  customsOffice: string
  purposeOfImport: string
  items: any[]
  documents: Record<string, any>
  photo?: string | File | null
  photoFileName?: string | null
}

export default function ImportExportApplyPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState<ImportExportFormData>({
    // Company Info
    companyName: "",
    registrationNumber: "",
    taxId: "",
    address: "",
    contactPerson: "",
    email: "",
    phone: "",

    // Permit Details
    permitType: "",
    duration: "",
    customsOffice: "",
    purposeOfImport: "",

    // Items
    items: [] as any[],

    // Documents
    documents: {
      companyRegistration: null,
      taxCertificate: null,
      customsLicense: null,
      itemSpecifications: null,
      proformaInvoice: null,
    },
    photo: null,
    photoFileName: null,
  })

  const steps = [
    { number: 1, title: "Company Info", description: "Business details" },
    { number: 2, title: "Permit Details", description: "Type & purpose" },
    { number: 3, title: "Items", description: "Equipment list" },
    { number: 4, title: "Documents", description: "Required files" },
    { number: 5, title: "Review", description: "Confirm & submit" },
  ]

  const progress = (currentStep / steps.length) * 100

  const updateFormData = (data: any) => {
    setFormData((prev) => ({ ...prev, ...data }))
  }

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    try {
      // Upload representative photo as Document and remove base64 from payload
      let documents: any = {}
      if (formData.photo && typeof formData.photo === "string" && formData.photo.startsWith("data:image")) {
        try {
          const blob = await fetch(formData.photo).then((r) => r.blob())
          const fileName = formData.photoFileName || "representative_photo.jpg"
          const file = new File([blob], fileName, { type: blob.type || "image/jpeg" })
          const uploaded = await documentsApi.upload(file, { name: fileName, purpose: "companyRepresentativePhoto" })
          if (uploaded?.id) documents.companyRepresentativePhoto = uploaded.id
        } catch (e) {
          console.warn("[v0] Import/Export representative photo upload failed", e)
        }
      }
      else if (formData.photo && typeof (formData.photo as any).size === "number") {
        try {
          const file: File = formData.photo as any
          const fileName = formData.photoFileName || file.name || "representative_photo.jpg"
          const uploaded = await documentsApi.upload(file, { name: fileName, purpose: "companyRepresentativePhoto" })
          if (uploaded?.id) documents.companyRepresentativePhoto = uploaded.id
        } catch (e) {
          console.warn("[v0] Import/Export representative photo upload failed (file)", e)
        }
      }

      const { photo, photoFileName, ...rest } = formData as any
      const payloadData = { 
        ...rest, 
        documents: { 
          ...(rest.documents || {}), 
          ...(documents || {}) 
        } 
      }

      const application = await applicationsApi.create({
        license_type: "import_export",
        data: payloadData,
      })

      console.log("[v0] Import/Export application submitted:", application)
      router.push("/dashboard/applications")
    } catch (err: any) {
      console.error("[v0] Submit error:", err)
      let message = err?.message || "Failed to submit application"
      if (err?.error && typeof err.error === 'object') {
        const fieldErrors = Object.entries(err.error)
          .map(([field, messages]: [string, any]) => {
            if (Array.isArray(messages)) return `${field}: ${messages.join(', ')}`
            if (typeof messages === 'object') return `${field}: ${JSON.stringify(messages)}`
            return `${field}: ${messages}`
          })
          .join('\n')
        message = fieldErrors || message
      }
      setError(message)
      alert(message)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Import/Export Permit Application</h1>
              <p className="text-xs text-muted-foreground">
                Step {currentStep} of {steps.length}
              </p>
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <Progress value={progress} className="h-2 mb-4" />
          <div className="grid grid-cols-5 gap-2">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div
                  className={`w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center font-semibold text-sm ${
                    currentStep >= step.number ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step.number}
                </div>
                <div
                  className={`text-xs font-medium ${
                    currentStep >= step.number ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{steps[currentStep - 1].title}</CardTitle>
            <CardDescription>{steps[currentStep - 1].description}</CardDescription>
          </CardHeader>
          <CardContent>
            {error && <div className="mb-4 text-sm text-destructive whitespace-pre-wrap">{error}</div>}
            {currentStep === 1 && <ImportExportStep1 data={formData} updateData={updateFormData} onNext={handleNext} />}
            {currentStep === 2 && (
              <ImportExportStep2 data={formData} updateData={updateFormData} onNext={handleNext} onBack={handleBack} />
            )}
            {currentStep === 3 && (
              <ImportExportStep3 data={formData} updateData={updateFormData} onNext={handleNext} onBack={handleBack} />
            )}
            {currentStep === 4 && (
              <ImportExportStep4 data={formData} updateData={updateFormData} onNext={handleNext} onBack={handleBack} />
            )}
            {currentStep === 5 && <ImportExportStep5 data={formData} onBack={handleBack} onSubmit={handleSubmit} />}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
