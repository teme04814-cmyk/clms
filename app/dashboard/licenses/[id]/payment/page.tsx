"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { motion } from "framer-motion"
import { Building2, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import CategoryGrid from "@/components/payment/CategoryGrid"
import ContractorGrade from "@/components/payment/ContractorGrade"
import ContractorPayment from "@/components/payment/ContractorPayment"
import PaymentSuccess from "@/components/payment/PaymentSuccess"
import SimplePayment from "@/components/payment/SimplePayment"
import { usePaymentFlow } from "@/hooks/usePaymentFlow"
import { licensesApi } from "@/lib/api/django-client"
import { generateLicensePDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"
import { generateQRDataURL, createVerificationUrl } from "@/lib/qr/qr-utils"

export default function LicensePaymentPage() {
  const flow = usePaymentFlow()
  const [isPaying, setIsPaying] = useState(false)
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = params?.id

  const downloadLicensePdf = async (licenseId: string) => {
    try {
      const data = await licensesApi.getDetail(String(licenseId))
      const d = data?.data || {}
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
      const licenseObj = {
        id: registrationNumber,
        type: d.type || typeLabelMap[data.license_type as keyof typeof typeLabelMap] || "License",
        category: d.category || "License",
        holderName: d.holderName || data.holder_name || "",
        companyName: d.companyName || data.company_name || "",
        registrationNumber,
        issueDate: d.issueDate || data.issued_date || new Date().toISOString(),
        expiryDate: d.expiryDate || data.expiry_date || new Date().toISOString(),
        status: data.status || "active",
        verificationUrl: d.verificationUrl || "",
      }
      const verificationUrl = typeof window !== "undefined" 
        ? `${window.location.origin}/verify?licenseNumber=${encodeURIComponent(String(licenseObj.id))}`
        : (licenseObj.verificationUrl || createVerificationUrl(undefined as any, licenseObj.id))
      const qrPayload = {
        id: String(licenseObj.id),
        registrationNumber: String(licenseObj.registrationNumber),
        type: String(licenseObj.type),
        category: "License",
        holderName: String(licenseObj.holderName || ""),
        companyName: String(licenseObj.companyName || ""),
        issueDate: new Date(licenseObj.issueDate).toISOString(),
        expiryDate: new Date(licenseObj.expiryDate).toISOString(),
        status: String(licenseObj.status || "active"),
        verificationUrl
      }
      const qrUrl = await generateQRDataURL(JSON.stringify(qrPayload), { width: 300 })
      const pdf = await generateLicensePDF({
        ...licenseObj,
        verificationUrl,
        qrDataUrl: qrUrl,
      })
      downloadPDF(pdf, `License-${licenseObj.id}.pdf`)
    } catch {
      // no-op: keep UI unchanged on failure
    }
  }

  const callMockTelebirr = async () => {
    const amt = flow.amountETB
    const phone = flow.phoneNumber
    if (!amt || !phone || !flow.termsAccepted) return
    setIsPaying(true)
    try {
      const resp = await fetch("/api/payments/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt, method: "telebirr", phoneNumber: phone }),
      })
      const json = await resp.json()
      if (!resp.ok || !json?.success) {
        throw new Error(json?.error || "Payment failed")
      }
      flow.onPaymentSuccess()
      if (id) { await downloadLicensePdf(String(id)) }
    } catch (e) {
    } finally {
      setIsPaying(false)
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100">
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
              <Building2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Telebirr Payment</h1>
              <p className="text-xs text-slate-600">ETB currency</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <Button variant="outline" onClick={() => flow.resetFlow()}>Reset</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-6 max-w-4xl mx-auto"
        >
          {flow.step === "select" && (
            <CategoryGrid
              categories={flow.categories}
              onSelect={flow.selectCategory}
              IconForCategory={flow.IconForCategory}
            />
          )}

          {flow.step === "contractor" && flow.contractorSubStep === "grade" && (
            <ContractorGrade
              grades={flow.grades}
              selectedGradeId={flow.selectedGradeId}
              onSelectGrade={(id) => flow.setSelectedGradeId(id)}
              onContinue={flow.proceedFromGrade}
            />
          )}

          {flow.step === "contractor" && flow.contractorSubStep === "payment" && (
            <ContractorPayment
              amountETB={flow.amountETB}
              phoneNumber={flow.phoneNumber}
              termsAccepted={flow.termsAccepted}
              onPhoneChange={(v) => flow.setPhoneNumber(v)}
              onToggleTerms={(v) => flow.setTermsAccepted(v)}
              onPay={callMockTelebirr}
            />
          )}

          {flow.step === "contractor" && flow.contractorSubStep === "success" && (
            <PaymentSuccess
              gradeLabel={flow.selectedGradeObj.label}
              amountETB={flow.amountETB}
              onViewDetails={() => alert("Demo: Payment details")}
              onBackDashboard={() => flow.resetFlow()}
            />
          )}

          {flow.step === "pay" && flow.selectedCategoryObj && (
            <SimplePayment
              categoryLabel={flow.selectedCategoryObj.label}
              amountETB={flow.amountETB}
              phoneNumber={flow.phoneNumber}
              termsAccepted={flow.termsAccepted}
              onPhoneChange={(v) => flow.setPhoneNumber(v)}
              onToggleTerms={(v) => flow.setTermsAccepted(v)}
              onPay={callMockTelebirr}
            />
          )}
        </motion.div>
      </main>
    </div>
  )
}
