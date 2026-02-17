import Link from "next/link"
import { Footer } from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { ArrowLeft, HelpCircle } from "lucide-react"

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-white" />
             </div>
             <span className="text-slate-900">System FAQs</span>
           </div>
           <Button variant="ghost" asChild>
             <Link href="/"><ArrowLeft className="mr-2 h-4 w-4"/> Back to Home</Link>
           </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-3xl">
         <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-slate-900 mb-4">Frequently Asked Questions</h1>
            <p className="text-lg text-slate-600">
              Find answers to common questions about the Construction License Management System.
            </p>
         </div>

         <div className="bg-white rounded-xl shadow-sm border p-6">
           <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger>How long does the verification process take?</AccordionTrigger>
              <AccordionContent>
                Our system uses AI for initial document verification, which happens almost instantly. However, the final approval by the authority typically takes 1-3 business days depending on the volume of applications.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>What documents do I need to apply for a contractor license?</AccordionTrigger>
              <AccordionContent>
                The required documents vary by grade but generally include:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Commercial Registration Certificate</li>
                  <li>Tax Clearance Certificate</li>
                  <li>Proof of Office/Ownership</li>
                  <li>Curriculum Vitae (CV) of Technical Staff</li>
                  <li>Equipment Ownership/Rental Agreements</li>
                </ul>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>Can I update my application after submission?</AccordionTrigger>
              <AccordionContent>
                Once an application is submitted, it enters the processing queue and cannot be edited directly. However, if the reviewing officer requests additional information or changes, you will receive a notification to update your application.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger>How do I renew my license?</AccordionTrigger>
              <AccordionContent>
                You can renew your license from your dashboard by clicking the "Renew" button on your active license card. Renewal applications should be submitted at least 30 days before the expiry date.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-5">
              <AccordionTrigger>Is my data secure?</AccordionTrigger>
              <AccordionContent>
                Yes, CLMS follows strict data protection protocols. All personal data and uploaded documents are encrypted, and we comply with national data protection regulations.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-6">
              <AccordionTrigger>How does the QR code verification work?</AccordionTrigger>
              <AccordionContent>
                Every license issued by CLMS contains a unique QR code. Anyone can scan this code to view the real-time status and details of the license on our public verification portal, ensuring authenticity.
              </AccordionContent>
            </AccordionItem>
           </Accordion>
         </div>
      </main>

      <Footer />
    </div>
  )
}
