"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Building2, ArrowLeft, TrendingUp, TrendingDown, Users, FileText, DollarSign, CheckCircle } from "lucide-react"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { useToast } from "@/hooks/use-toast"
import { djangoApiRequest } from "@/lib/config/django-api"

export default function AnalyticsDashboard() {
  const { toast } = useToast()
  const [timeRange, setTimeRange] = useState("month")
  const [loading, setLoading] = useState(true)
  const [totals, setTotals] = useState<{ totalApplications: number; approvalRate: number; totalRevenue: number; activeUsers: number }>({ totalApplications: 0, approvalRate: 0, totalRevenue: 0, activeUsers: 0 })

  const [applicationTrends, setApplicationTrends] = useState<Array<{ month: string; applications: number; approved: number; rejected: number; pending: number }>>([
    { month: "Jan", applications: 45, approved: 32, rejected: 8, pending: 5 },
    { month: "Feb", applications: 52, approved: 38, rejected: 10, pending: 4 },
    { month: "Mar", applications: 48, approved: 35, rejected: 9, pending: 4 },
    { month: "Apr", applications: 61, approved: 45, rejected: 11, pending: 5 },
    { month: "May", applications: 58, approved: 42, rejected: 10, pending: 6 },
    { month: "Jun", applications: 67, approved: 51, rejected: 12, pending: 4 },
  ])

  const [licenseTypes, setLicenseTypes] = useState<Array<{ name: string; value: number; color?: string }>>([
    { name: "Contractor License", value: 425, color: "#3B82F6" },
    { name: "Professional License", value: 312, color: "#10B981" },
    { name: "Import/Export", value: 198, color: "#F59E0B" },
    { name: "Partnership", value: 145, color: "#8B5CF6" },
    { name: "Vehicle Registration", value: 267, color: "#EC4899" },
  ])

  const [revenueData, setRevenueData] = useState<Array<{ month: string; revenue: number }>>([
    { month: "Jan", revenue: 45000 },
    { month: "Feb", revenue: 52000 },
    { month: "Mar", revenue: 48000 },
    { month: "Apr", revenue: 61000 },
    { month: "May", revenue: 58000 },
    { month: "Jun", revenue: 67000 },
  ])

  const [processingTimes, setProcessingTimes] = useState<Array<{ type: string; avgDays: number }>>([
    { type: "Contractor", avgDays: 7.2 },
    { type: "Professional", avgDays: 5.8 },
    { type: "Import/Export", avgDays: 9.3 },
    { type: "Partnership", avgDays: 6.5 },
    { type: "Vehicle", avgDays: 3.2 },
  ])

  useEffect(() => {
    const load = async () => {
      try {
        const data = await djangoApiRequest("/api/admin/analytics/")
        const t = {
          totalApplications: Number(data?.totals?.applications ?? data?.totalApplications ?? 0),
          approvalRate: Number(data?.totals?.approval_rate ?? data?.approvalRate ?? 0),
          totalRevenue: Number(data?.totals?.revenue ?? data?.totalRevenue ?? 0),
          activeUsers: Number(data?.totals?.active_users ?? data?.activeUsers ?? 0),
        }
        setTotals(t)
        if (Array.isArray(data?.applicationTrends)) setApplicationTrends(data.applicationTrends)
        if (Array.isArray(data?.licenseTypes)) setLicenseTypes(data.licenseTypes)
        if (Array.isArray(data?.revenueData)) setRevenueData(data.revenueData)
        if (Array.isArray(data?.processingTimes)) setProcessingTimes(data.processingTimes)
      } catch (e: any) {
        toast({ title: "Error", description: e?.message || "Failed to fetch analytics", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [toast])

  const totalApplications = totals.totalApplications || applicationTrends.reduce((sum, item) => sum + item.applications, 0)
  const totalApproved = applicationTrends.reduce((sum, item) => sum + item.approved, 0)
  const approvalRate = (totals.approvalRate || ((totalApproved / (totalApplications || 1)) * 100)).toFixed(1)
  const totalRevenue = totals.totalRevenue || revenueData.reduce((sum, item) => sum + item.revenue, 0)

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
                <h1 className="text-xl font-bold text-slate-900">Analytics Dashboard</h1>
                <p className="text-sm text-slate-600">System performance and insights</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="quarter">Last Quarter</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" asChild>
                <Link href="/admin">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Admin
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-600">Total Applications</CardTitle>
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? "…" : totalApplications}</div>
              <div className="flex items-center gap-1 text-sm text-emerald-600 mt-2">
                <TrendingUp className="h-4 w-4" />
                <span>+12.5%</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-600">Approval Rate</CardTitle>
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? "…" : `${approvalRate}%`}</div>
              <div className="flex items-center gap-1 text-sm text-emerald-600 mt-2">
                <TrendingUp className="h-4 w-4" />
                <span>+2.3%</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-600">Total Revenue</CardTitle>
                <DollarSign className="h-5 w-5 text-amber-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? "…" : `$${(totalRevenue / 1000).toFixed(0)}K`}</div>
              <div className="flex items-center gap-1 text-sm text-emerald-600 mt-2">
                <TrendingUp className="h-4 w-4" />
                <span>+18.2%</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-600">Active Users</CardTitle>
                <Users className="h-5 w-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? "…" : (totals.activeUsers || 0).toLocaleString()}</div>
              <div className="flex items-center gap-1 text-sm text-red-600 mt-2">
                <TrendingDown className="h-4 w-4" />
                <span>-3.1%</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Application Trends</CardTitle>
              <CardDescription>Monthly application submissions and outcomes</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={applicationTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" />
                  <YAxis stroke="#64748B" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "8px" }}
                  />
                  <Legend />
                  <Bar dataKey="approved" fill="#10B981" name="Approved" />
                  <Bar dataKey="rejected" fill="#EF4444" name="Rejected" />
                  <Bar dataKey="pending" fill="#F59E0B" name="Pending" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>License Distribution</CardTitle>
              <CardDescription>Breakdown by license type</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={licenseTypes}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {licenseTypes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Growth</CardTitle>
              <CardDescription>Monthly revenue from license fees and renewals</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" />
                  <YAxis stroke="#64748B" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "8px" }}
                    formatter={(value: number) => `$${value.toLocaleString()}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3B82F6"
                    strokeWidth={3}
                    dot={{ fill: "#3B82F6", r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Average Processing Time</CardTitle>
              <CardDescription>Time to process applications by type (in days)</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={processingTimes} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" stroke="#64748B" />
                  <YAxis dataKey="type" type="category" stroke="#64748B" width={100} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "8px" }}
                    formatter={(value: number) => `${value} days`}
                  />
                  <Bar dataKey="avgDays" fill="#8B5CF6" name="Avg Days" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system activities and milestones</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { action: "45 new applications submitted", time: "2 hours ago", color: "text-blue-600" },
                { action: "32 licenses approved and issued", time: "4 hours ago", color: "text-emerald-600" },
                { action: "$12,500 in renewal payments received", time: "6 hours ago", color: "text-amber-600" },
                { action: "8 applications flagged for review", time: "8 hours ago", color: "text-red-600" },
                { action: "System backup completed successfully", time: "12 hours ago", color: "text-slate-600" },
              ].map((activity, index) => (
                <div key={index} className="flex items-center justify-between py-3 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`h-2 w-2 rounded-full ${activity.color.replace("text-", "bg-")}`}></div>
                    <span className="text-slate-900">{activity.action}</span>
                  </div>
                  <span className="text-sm text-slate-500">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
