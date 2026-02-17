import Link from "next/link"
import { Footer } from "@/components/Footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Mail, Phone, MapPin, MessageSquare } from "lucide-react"

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
             </div>
             <span className="text-slate-900">Contact Us</span>
           </div>
           <Button variant="ghost" asChild>
             <Link href="/"><ArrowLeft className="mr-2 h-4 w-4"/> Back to Home</Link>
           </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-5xl">
         <div className="text-center mb-12">
            <h1 className="text-3xl font-bold text-slate-900 mb-4">Get in Touch</h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Have questions about the system or your application? Reach out to the technical support team or the licensing authority.
            </p>
         </div>

         <div className="grid md:grid-cols-2 gap-8 mb-12">
            <Card className="border-blue-100 shadow-sm">
              <CardHeader>
                <CardTitle className="text-blue-700">Technical Support</CardTitle>
                <CardDescription>For system issues, login problems, and bug reports</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Email Support</h4>
                    <p className="text-sm text-slate-600">jit-support@jimmauniversity.edu</p>
                    <p className="text-xs text-slate-500 mt-1">Response time: 24-48 hours</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Helpline</h4>
                    <p className="text-sm text-slate-600">+251 123 456 789</p>
                    <p className="text-xs text-slate-500 mt-1">Mon-Fri, 8:30 AM - 5:30 PM</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Office Location</h4>
                    <p className="text-sm text-slate-600">
                      Jimma University Institute of Technology<br/>
                      Jimma, Oromia, Ethiopia
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-100 shadow-sm">
              <CardHeader>
                <CardTitle className="text-emerald-700">Licensing Authority</CardTitle>
                <CardDescription>For application inquiries, regulations, and approvals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                 <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">General Inquiries</h4>
                    <p className="text-sm text-slate-600">info@oromia-construction.gov.et</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Regional Bureau</h4>
                    <p className="text-sm text-slate-600">+251 115 555 555</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Headquarters</h4>
                    <p className="text-sm text-slate-600">
                      Oromia Construction Bureau<br/>
                      Finfinne, Ethiopia
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
         </div>
      </main>

      <Footer />
    </div>
  )
}
