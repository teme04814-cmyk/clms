import Link from "next/link"
import { Footer } from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, BookOpen, FileText, CheckCircle2, HelpCircle } from "lucide-react"

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-white" />
             </div>
             <span className="text-slate-900">Help Center</span>
           </div>
           <Button variant="ghost" asChild>
             <Link href="/"><ArrowLeft className="mr-2 h-4 w-4"/> Back to Home</Link>
           </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-5xl">
         <div className="text-center mb-12">
            <h1 className="text-3xl font-bold text-slate-900 mb-4">How can we help you?</h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Browse our guides and workflows to understand how to apply for licenses, verify documents, and manage your account.
            </p>
         </div>

         <div className="grid md:grid-cols-2 gap-8 mb-16">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Application Workflow
                </CardTitle>
                <CardDescription>Step-by-step process for new licenses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {[
                    { title: "1. Register Account", desc: "Create a verified account using your email and phone number." },
                    { title: "2. Choose Service", desc: "Select the license type (Contractor, Professional, etc.) from the dashboard." },
                    { title: "3. Upload Documents", desc: "Submit required documents. Our AI automatically verifies them." },
                    { title: "4. Review & Payment", desc: "Review your application and pay the processing fee." },
                    { title: "5. Approval", desc: "Track status. Once approved, download your digital license with QR code." }
                  ].map((step, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                        {i + 1}
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900">{step.title}</h4>
                        <p className="text-sm text-slate-600">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
               <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  User Guides
                </CardTitle>
                <CardDescription>Detailed instructions for common tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg border bg-white hover:border-blue-300 transition-colors cursor-pointer">
                  <h4 className="font-semibold text-slate-900 mb-1">Document Verification Guide</h4>
                  <p className="text-sm text-slate-600">Learn how our OCR technology checks your documents and how to avoid common rejection reasons.</p>
                </div>
                <div className="p-4 rounded-lg border bg-white hover:border-blue-300 transition-colors cursor-pointer">
                  <h4 className="font-semibold text-slate-900 mb-1">Managing Partnerships</h4>
                  <p className="text-sm text-slate-600">How to register joint ventures and manage partner signatures.</p>
                </div>
                <div className="p-4 rounded-lg border bg-white hover:border-blue-300 transition-colors cursor-pointer">
                  <h4 className="font-semibold text-slate-900 mb-1">License Renewal</h4>
                  <p className="text-sm text-slate-600">Steps to renew your license before it expires to avoid penalties.</p>
                </div>
              </CardContent>
            </Card>
         </div>

         <div className="bg-blue-600 rounded-2xl p-8 text-white text-center">
           <h2 className="text-2xl font-bold mb-4">Still need help?</h2>
           <p className="mb-6 text-blue-100">Our support team is available to assist you with any technical issues.</p>
           <Button variant="secondary" size="lg" asChild>
             <Link href="/contact">Contact Support</Link>
           </Button>
         </div>
      </main>

      <Footer />
    </div>
  )
}
