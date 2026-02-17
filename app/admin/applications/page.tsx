"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Building2, Search, Filter, Eye, ArrowLeft, Loader2 } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { applicationsApi } from "@/lib/api/django-client"

interface Application {
  id: string
  type: string
  applicantName: string
  companyName: string
  submittedDate: string
  status: "pending" | "under_review" | "approved" | "rejected"
  priority: "high" | "medium" | "low"
}

export default function AdminApplications() {
  const [applications, setApplications] = useState<Application[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setIsLoading(true)
        const data = await applicationsApi.list()
        const arr = Array.isArray(data) ? data : []
        const normalizeStatus = (s: string) => {
          if (s === "info_requested" || s === "resubmitted") return "under_review"
          if (s === "pending" || s === "approved" || s === "rejected") return s
          return s || "pending"
        }
        const typeLabel = (t: string) => {
          switch (t) {
            case "contractor":
              return "Contractor License"
            case "professional":
              return "Professional License"
            case "import_export":
              return "Import/Export Permit"
            case "partnership":
              return "Partnership Registration"
            default:
              return t
          }
        }
        const mapped = arr.map((a: any) => {
          const dataObj = a.data || {}
          const applicantName =
            dataObj.applicantName ||
            dataObj.fullName ||
            a.applicant ||
            ""
          const companyName =
            dataObj.companyName ||
            dataObj.company_name ||
            ""
          const submittedDate = a.created_at || a.updated_at || new Date().toISOString()
          return {
            id: String(a.id),
            type: typeLabel(a.license_type || a.type || ""),
            applicantName: String(applicantName),
            companyName: String(companyName || "N/A"),
            submittedDate: String(submittedDate),
            status: normalizeStatus(String(a.status || "pending")) as "pending" | "under_review" | "approved" | "rejected",
            priority: "medium" as "high" | "medium" | "low",
          } as Application
        })
        setApplications(mapped)
      } catch (err: any) {
        console.error("[v0] Failed to fetch admin applications:", err)
        setError(err.message || "Failed to load applications")
        // Use empty array on error
        setApplications([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchApplications()
  }, [])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
            Pending
          </Badge>
        )
      case "under_review":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300">
            Under Review
          </Badge>
        )
      case "approved":
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300">
            Approved
          </Badge>
        )
      case "rejected":
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300">
            Rejected
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge variant="destructive">High</Badge>
      case "medium":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
            Medium
          </Badge>
        )
      case "low":
        return <Badge variant="outline">Low</Badge>
      default:
        return <Badge variant="outline">{priority}</Badge>
    }
  }

  const filteredApplications = applications.filter((app) => {
    const idStr = String(app.id || "")
    const nameStr = String(app.applicantName || "")
    const companyStr = String(app.companyName || "")
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      idStr.toLowerCase().includes(term) ||
      nameStr.toLowerCase().includes(term) ||
      companyStr.toLowerCase().includes(term)
    const matchesStatus = statusFilter === "all" || app.status === statusFilter
    const matchesType = typeFilter === "all" || app.type === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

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
                <h1 className="text-xl font-bold text-slate-900">Application Review</h1>
                <p className="text-sm text-slate-600">Review and process applications</p>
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
        {isLoading ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Loader2 className="h-12 w-12 text-slate-300 mx-auto mb-4 animate-spin" />
              <p className="text-slate-500">Loading applications...</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-red-600 font-semibold mb-4">{error}</p>
              <Button asChild>
                <Link href="/admin">Back to Admin</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Filter Applications</CardTitle>
                <CardDescription>Search and filter applications by various criteria</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Search by ID, name, or company..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="under_review">Under Review</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="Contractor License">Contractor License</SelectItem>
                      <SelectItem value="Professional License">Professional License</SelectItem>
                      <SelectItem value="Import/Export Permit">Import/Export Permit</SelectItem>
                      <SelectItem value="Partnership Registration">Partnership Registration</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4">
              {filteredApplications.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Building2 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">No applications found matching your filters</p>
                  </CardContent>
                </Card>
              ) : (
                filteredApplications.map((app) => (
                  <Card key={app.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-slate-900">{app.id}</h3>
                            {getStatusBadge(app.status)}
                            {getPriorityBadge(app.priority)}
                          </div>
                          <div className="grid gap-2 text-sm">
                            <div className="flex gap-2">
                              <span className="font-medium text-slate-700">Type:</span>
                              <span className="text-slate-600">{app.type}</span>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-medium text-slate-700">Applicant:</span>
                              <span className="text-slate-600">{app.applicantName}</span>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-medium text-slate-700">Company:</span>
                              <span className="text-slate-600">{app.companyName}</span>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-medium text-slate-700">Submitted:</span>
                              <span className="text-slate-600">{new Date(app.submittedDate).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <Button asChild>
                          <Link href={`/admin/applications/${app.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            Review
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
