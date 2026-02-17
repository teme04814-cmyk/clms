import Link from "next/link"
import { Footer } from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileCheck } from "lucide-react"

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <FileCheck className="w-5 h-5 text-white" />
             </div>
             <span className="text-slate-900">Terms of Service</span>
           </div>
           <Button variant="ghost" asChild>
             <Link href="/"><ArrowLeft className="mr-2 h-4 w-4"/> Back to Home</Link>
           </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-4xl">
         <div className="bg-white rounded-xl shadow-sm border p-8 md:p-12">
           <h1 className="text-3xl font-bold text-slate-900 mb-6">Terms of Service</h1>
           <p className="text-slate-500 mb-8 text-sm">Last Updated: February 2026</p>
           
           <div className="prose prose-slate max-w-none">
              <p className="lead text-lg text-slate-700 mb-6">
                Welcome to the Construction License Management System (CLMS). By accessing or using our platform, you agree to comply with and be bound by the following terms and conditions.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">1. Acceptance of Terms</h3>
              <p className="text-slate-600 mb-6">
                By registering an account or using any services on CLMS, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">2. User Responsibilities</h3>
              <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-6">
                <li>You agree to provide accurate, current, and complete information during registration and application processes.</li>
                <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                <li>You must not use the system for any illegal or unauthorized purpose.</li>
                <li>You agree not to upload false, forged, or misleading documents. Submission of fraudulent documents may lead to legal action and permanent ban from the system.</li>
              </ul>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">3. Digital Signatures</h3>
              <p className="text-slate-600 mb-6">
                CLMS employs digital signature technology. You agree that your digital signature or electronic acceptance of terms and applications is legally binding and equivalent to a physical signature.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">4. License Issuance and Revocation</h3>
              <p className="text-slate-600 mb-6">
                The issuance of licenses is subject to the approval of the relevant construction authority. The authority reserves the right to suspend or revoke any license if it is found to be obtained through fraud, or if the licensee fails to comply with construction regulations.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">5. Liability Disclaimer</h3>
              <p className="text-slate-600 mb-6">
                CLMS is a platform for processing applications. While we strive for accuracy, we are not liable for any damages arising from system downtime, data loss, or decisions made by the licensing authority.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">6. Modifications</h3>
              <p className="text-slate-600 mb-6">
                We reserve the right to modify these terms at any time. Continued use of the system after changes constitutes acceptance of the new terms.
              </p>
           </div>
         </div>
      </main>

      <Footer />
    </div>
  )
}
