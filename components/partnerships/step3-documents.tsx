"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, FileText, CheckCircle2, Loader2 } from "lucide-react"
import { useState } from "react"
import { documentsApi } from "@/lib/api/django-client"
import { useToast } from "@/hooks/use-toast"

interface Step3Props {
  data: any
  updateData: (data: any) => void
  onNext: () => void
  onBack: () => void
}

export function PartnershipStep3({ data, updateData, onNext, onBack }: Step3Props) {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, boolean>>({})
  const [uploading, setUploading] = useState<Record<string, boolean>>({})
  const { toast } = useToast()

  const documents = [
    { key: "partnershipAgreement", label: "Partnership/JV Agreement", required: true },
    { key: "partnersLicenses", label: "All Partners' Licenses", required: true },
    { key: "projectContract", label: "Project Contract/Award Letter", required: true },
    { key: "financialGuarantee", label: "Financial Guarantee/Bond", required: true },
  ]

  const handleFileUpload = async (key: string, files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0]
      setUploading((prev) => ({ ...prev, [key]: true }))
      try {
        const response = await documentsApi.upload(file, {
          type: key,
          originalName: file.name,
        })
        setUploadedFiles((prev) => ({ ...prev, [key]: true }))
        updateData({
          documents: {
            ...data.documents,
            [key]: response.id,
            [`${key}_name`]: file.name,
            [`${key}_url`]: response.file,
          },
        })
        toast({ title: "Upload Successful", description: `${file.name} uploaded successfully.` })
      } catch (error) {
        toast({ title: "Upload Failed", description: "Failed to upload document.", variant: "destructive" })
      } finally {
        setUploading((prev) => ({ ...prev, [key]: false }))
      }
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onNext()
  }

  const allRequiredUploaded = documents.filter((doc) => doc.required).every((doc) => uploadedFiles[doc.key] || data.documents[doc.key])

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        {documents.map((doc) => (
          <Card key={doc.key}>
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  {uploading[doc.key] ? (
                    <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  ) : uploadedFiles[doc.key] || data.documents[doc.key] ? (
                    <CheckCircle2 className="w-6 h-6 text-accent" />
                  ) : (
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-sm font-semibold">{doc.label}</Label>
                    {doc.required && <span className="text-xs text-destructive">*</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">Accepted formats: PDF, JPG, PNG (Max 10MB)</p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant={uploadedFiles[doc.key] || data.documents[doc.key] ? "outline" : "default"}
                      size="sm"
                      onClick={() => document.getElementById(`file-${doc.key}`)?.click()}
                      disabled={uploading[doc.key]}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploading[doc.key] ? "Uploading..." : (uploadedFiles[doc.key] || data.documents[doc.key] ? "Replace File" : "Upload File")}
                    </Button>
                    {(uploadedFiles[doc.key] || data.documents[doc.key]) && (
                      <span className="text-xs text-muted-foreground">{data.documents[`${doc.key}_name`] || "File uploaded"}</span>
                    )}
                  </div>
                  <input
                    id={`file-${doc.key}`}
                    type="file"
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload(doc.key, e.target.files)}
                    disabled={uploading[doc.key]}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-between gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" disabled={!allRequiredUploaded}>
          Continue to Review
        </Button>
      </div>
    </form>
  )
}
