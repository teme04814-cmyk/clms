import Link from "next/link"
import { Footer } from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Shield } from "lucide-react"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
             </div>
             <span className="text-slate-900">Privacy Policy</span>
           </div>
           <Button variant="ghost" asChild>
             <Link href="/"><ArrowLeft className="mr-2 h-4 w-4"/> Back to Home</Link>
           </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-4xl">
         <div className="bg-white rounded-xl shadow-sm border p-8 md:p-12">
           <h1 className="text-3xl font-bold text-slate-900 mb-6">Privacy Policy</h1>
           <p className="text-slate-500 mb-8 text-sm">Last Updated: February 2026</p>
           
           <div className="prose prose-slate max-w-none">
              <p className="lead text-lg text-slate-700 mb-6">
                This Privacy Policy describes how the Construction License Management System (CLMS) collects, uses, and protects personal data. 
                We are committed to ensuring the privacy and security of your information in compliance with applicable data protection laws.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">1. Information We Collect</h3>
              <p className="text-slate-600 mb-4">
                We collect the following types of information to provide licensing services:
              </p>
              <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-6">
                <li><strong>Personal Identification:</strong> Name, email address, phone number, and national ID details.</li>
                <li><strong>Business Information:</strong> Company name, registration number, tax identification number (TIN).</li>
                <li><strong>Documents:</strong> Scanned copies of certificates, educational credentials, and legal documents required for verification.</li>
                <li><strong>System Usage Data:</strong> Logs of your interactions with the platform for security and audit purposes.</li>
              </ul>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">2. How We Use Your Information</h3>
              <p className="text-slate-600 mb-4">
                Your data is used solely for the following purposes:
              </p>
              <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-6">
                <li>Processing license applications and renewals.</li>
                <li>Verifying the authenticity of submitted documents using AI and manual review.</li>
                <li>Communicating with you regarding application status and system updates.</li>
                <li>Maintaining a public register of valid licenses (limited to public information like License Number and Status).</li>
                <li>Complying with legal and regulatory obligations.</li>
              </ul>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">3. Data Security</h3>
              <p className="text-slate-600 mb-6">
                We implement industry-standard security measures, including encryption, access controls, and regular security audits, to protect your data from unauthorized access, alteration, or disclosure.
              </p>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">4. Data Sharing</h3>
              <p className="text-slate-600 mb-6">
                We do not sell your personal data. We may share information with:
              </p>
              <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-6">
                <li><strong>Government Authorities:</strong> As required for regulatory compliance and oversight.</li>
                <li><strong>Verification Partners:</strong> To validate specific credentials (e.g., educational degrees).</li>
              </ul>

              <h3 className="text-xl font-semibold text-slate-900 mt-8 mb-4">5. Contact Us</h3>
              <p className="text-slate-600 mb-6">
                If you have any questions about this Privacy Policy or your data rights, please contact our Data Protection Officer via the Contact page.
              </p>
           </div>
         </div>
      </main>

      <Footer />
    </div>
  )
}
