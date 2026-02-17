"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Building2, ArrowLeft, Download, FileText, Calendar } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateApplicationsCSV, downloadCSV } from "@/lib/downloads/csv-generator"
import { generateReportPDF } from "@/lib/downloads/pdf-generator"
import { downloadPDF } from "@/lib/downloads/file-download"

export default function ReportsPage() {
  const { toast } = useToast()
  const [reportType, setReportType] = useState("applications")
  const [timeRange, setTimeRange] = useState("month")
  const [format, setFormat] = useState("pdf")
  const [includeCharts, setIncludeCharts] = useState(true)
  const [includeDetails, setIncludeDetails] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)

  const reportTypes = [
    { value: "applications", label: "Applications Report", description: "Detailed report on all applications" },
    { value: "licenses", label: "Licenses Report", description: "Active and expired licenses" },
    { value: "revenue", label: "Revenue Report", description: "Financial overview and payments" },
    { value: "performance", label: "Performance Report", description: "Processing times and efficiency" },
    { value: "compliance", label: "Compliance Report", description: "Regulatory compliance status" },
  ]

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const mockData = [
        {
          id: "APP-001",
          type: "Contractor License",
          applicantName: "John Smith",
          companyName: "ABC Construction",
          email: "john@abcconstruction.com",
          phone: "+1234567890",
          submittedDate: new Date().toISOString(),
          status: "approved",
        },
        {
          id: "APP-002",
          type: "Electrical License",
          applicantName: "Jane Doe",
          companyName: "XYZ Electric",
          email: "jane@xyzelectric.com",
          phone: "+0987654321",
          submittedDate: new Date().toISOString(),
          status: "pending",
        },
      ]

      if (format === "csv") {
        const csv = generateApplicationsCSV(mockData)
        downloadCSV(csv, `${reportType}-report-${new Date().toISOString().split("T")[0]}.csv`)
      } else if (format === "pdf") {
        const pdf = await generateReportPDF({
          reportType,
          timeRange,
          data: mockData,
          includeCharts,
          includeDetails,
        })
        downloadPDF(pdf, `${reportType}-report-${new Date().toISOString().split("T")[0]}.pdf`)
      }

      toast({
        title: "Report Generated",
        description: `Your ${reportType} report has been downloaded as ${format.toUpperCase()}.`,
      })
    } catch (error) {
      console.error("Error generating report:", error)
      toast({
        title: "Error",
        description: "Failed to generate report.",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownloadRecent = (reportName: string) => {
    toast({
      title: "Downloading",
      description: `Downloading ${reportName}...`,
    })
    setTimeout(() => {
      toast({
        title: "Downloaded",
        description: `${reportName} has been downloaded.`,
      })
    }, 1500)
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
                <h1 className="text-xl font-bold text-slate-900">Generate Reports</h1>
                <p className="text-sm text-slate-600">Create custom system reports</p>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Admin
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Report Configuration</CardTitle>
                <CardDescription>Configure your report parameters</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="report-type">Report Type</Label>
                  <Select value={reportType} onValueChange={setReportType}>
                    <SelectTrigger id="report-type" className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {reportTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-slate-500 mt-2">
                    {reportTypes.find((t) => t.value === reportType)?.description}
                  </p>
                </div>

                <div>
                  <Label htmlFor="time-range">Time Range</Label>
                  <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger id="time-range" className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="week">Last Week</SelectItem>
                      <SelectItem value="month">Last Month</SelectItem>
                      <SelectItem value="quarter">Last Quarter</SelectItem>
                      <SelectItem value="year">Last Year</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="format">Export Format</Label>
                  <Select value={format} onValueChange={setFormat}>
                    <SelectTrigger id="format" className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv">CSV File</SelectItem>
                      <SelectItem value="json">JSON Data</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label>Report Options</Label>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-charts"
                        checked={includeCharts}
                        onCheckedChange={(checked) => setIncludeCharts(checked as boolean)}
                      />
                      <Label htmlFor="include-charts" className="font-normal">
                        Include charts and visualizations
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-details"
                        checked={includeDetails}
                        onCheckedChange={(checked) => setIncludeDetails(checked as boolean)}
                      />
                      <Label htmlFor="include-details" className="font-normal">
                        Include detailed breakdowns
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="include-summary" defaultChecked />
                      <Label htmlFor="include-summary" className="font-normal">
                        Include executive summary
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="include-recommendations" />
                      <Label htmlFor="include-recommendations" className="font-normal">
                        Include recommendations
                      </Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Reports</CardTitle>
                <CardDescription>Previously generated reports</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: "Applications Report - June 2024", date: "2024-06-30", size: "2.4 MB" },
                    { name: "Revenue Report - Q2 2024", date: "2024-06-30", size: "1.8 MB" },
                    { name: "Performance Report - May 2024", date: "2024-05-31", size: "1.2 MB" },
                  ].map((report, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-slate-500" />
                        <div>
                          <p className="font-medium text-slate-900">{report.name}</p>
                          <p className="text-sm text-slate-500">
                            {new Date(report.date).toLocaleDateString()} • {report.size}
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleDownloadRecent(report.name)}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Report Preview</CardTitle>
                <CardDescription>What will be included</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900">
                      {reportTypes.find((t) => t.value === reportType)?.label}
                    </p>
                    <p className="text-sm text-slate-600">
                      Data from the {timeRange === "custom" ? "selected" : timeRange} period
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900">Time Range</p>
                    <p className="text-sm text-slate-600 capitalize">{timeRange}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Download className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900">Export Format</p>
                    <p className="text-sm text-slate-600 uppercase">{format}</p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm font-medium text-slate-700 mb-2">Included Sections:</p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    {includeCharts && <li>• Charts and visualizations</li>}
                    {includeDetails && <li>• Detailed breakdowns</li>}
                    <li>• Executive summary</li>
                    <li>• Data tables</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-600 to-blue-700 text-white">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-2">Ready to Generate?</h3>
                <p className="text-blue-100 text-sm mb-4">
                  Your report will be generated based on the selected parameters and will be available for download.
                </p>
                <Button
                  className="w-full bg-white text-blue-600 hover:bg-blue-50"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isGenerating ? "Generating..." : "Generate Report"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
