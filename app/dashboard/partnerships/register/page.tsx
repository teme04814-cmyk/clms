"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Users, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { PartnershipStep1 } from "@/components/partnerships/step1-basic-info"
import { PartnershipStep2 } from "@/components/partnerships/step2-partners"
import { PartnershipStep3 } from "@/components/partnerships/step3-documents"
import { PartnershipStep4 } from "@/components/partnerships/step4-review"
import { applicationsApi } from "@/lib/api/django-client"

export default function RegisterPartnershipPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState({
    partnershipName: "",
    partnershipType: "",
    registrationNumber: "",
    startDate: "",
    endDate: "",
    projectScope: "",
    projectLocation: "",
    estimatedValue: "",

    partners: [] as any[],

    documents: {
      partnershipAgreement: null,
      partnersLicenses: null,
      projectContract: null,
      financialGuarantee: null,
    },
  })

  const steps = [
    { number: 1, title: "Basic Information", description: "Partnership details" },
    { number: 2, title: "Partners", description: "Add partner companies" },
    { number: 3, title: "Documents", description: "Required files" },
    { number: 4, title: "Review", description: "Confirm & register" },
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
      // Submit as a Partnership Application for admin approval
      const app = await applicationsApi.create({
        license_type: "partnership",
        data: {
          partnershipName: formData.partnershipName || "",
          partnershipType: formData.partnershipType || "",
          startDate: formData.startDate || "",
          endDate: formData.endDate || "",
          projectScope: formData.projectScope || "",
          projectLocation: formData.projectLocation || "",
          estimatedValue: formData.estimatedValue || "",
          partners: formData.partners || [],
        },
        subtype: formData.partnershipType || "",
      } as any)

      console.log("[v0] Partnership application submitted:", app)
      router.push("/dashboard/partnerships")
    } catch (err: any) {
      console.error("[v0] Submit error:", err)
      alert(err?.message || "Failed to register partnership")
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Register Partnership</h1>
              <p className="text-xs text-muted-foreground">
                Step {currentStep} of {steps.length}
              </p>
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link href="/dashboard/partnerships">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Link>
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <Progress value={progress} className="h-2 mb-4" />
          <div className="grid grid-cols-4 gap-4">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div
                  className={`w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center font-semibold ${
                    currentStep >= step.number ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step.number}
                </div>
                <div
                  className={`text-sm font-medium ${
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
            {currentStep === 1 && <PartnershipStep1 data={formData} updateData={updateFormData} onNext={handleNext} />}
            {currentStep === 2 && (
              <PartnershipStep2 data={formData} updateData={updateFormData} onNext={handleNext} onBack={handleBack} />
            )}
            {currentStep === 3 && (
              <PartnershipStep3 data={formData} updateData={updateFormData} onNext={handleNext} onBack={handleBack} />
            )}
            {currentStep === 4 && <PartnershipStep4 data={formData} onBack={handleBack} onSubmit={handleSubmit} />}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
