"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Building2, Search, UserPlus, ArrowLeft, Mail, Phone, MoreVertical, Shield, Ban } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { djangoApiRequest } from "@/lib/config/django-api"

interface User {
  id: string
  name: string
  email: string
  phone: string
  role: "applicant" | "admin" | "reviewer"
  status: "active" | "suspended" | "pending"
  joinedDate: string
  licensesCount: number
}

export default function UsersManagement() {
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [newRole, setNewRole] = useState<"applicant" | "admin" | "reviewer">("applicant")
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showRoleDialog, setShowRoleDialog] = useState(false)
  const [showSuspendDialog, setShowSuspendDialog] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState("")

  useEffect(() => {
    const load = async () => {
      try {
        const data = await djangoApiRequest("/api/admin/users/")
        const arr = Array.isArray(data) ? data : (Array.isArray(data?.results) ? data.results : [])
        const mapped: User[] = arr.map((u: any) => {
          const first = String(u?.first_name || "").trim()
          const last = String(u?.last_name || "").trim()
          const full = `${first} ${last}`.trim()
          const name = full || String(u?.username || u?.email || "User").split("@")[0]
          const role: "applicant" | "admin" | "reviewer" =
            u?.is_staff ? "admin" : (u?.role === "reviewer" ? "reviewer" : "applicant")
          let status: "active" | "suspended" | "pending" = "active"
          if (u?.is_active === false) status = "suspended"
          if (u?.status === "pending") status = "pending"
          const joined = String(u?.date_joined || u?.created_at || new Date().toISOString())
          const licensesCount = Number(u?.licenses_count ?? 0)
          return {
            id: String(u?.id ?? ""),
            name,
            email: String(u?.email ?? ""),
            phone: String(u?.phone ?? ""),
            role,
            status,
            joinedDate: joined,
            licensesCount,
          }
        })
        setUsers(mapped)
      } catch (e: any) {
        toast({ title: "Error", description: e?.message || "Failed to load users", variant: "destructive" })
        setUsers([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [toast])

  const handleAddUser = async () => {
    if (!newUserEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive",
      })
      return
    }

    const newUser: User = {
      id: `USR-${String(users.length + 1).padStart(3, "0")}`,
      name: newUserEmail.split("@")[0],
      email: newUserEmail,
      phone: "+1-pending",
      role: "applicant",
      status: "pending",
      joinedDate: new Date().toISOString().split("T")[0],
      licensesCount: 0,
    }

    setUsers([...users, newUser])
    setShowAddDialog(false)
    setNewUserEmail("")
    toast({
      title: "User Added",
      description: `User ${newUserEmail} has been added successfully`,
    })
  }

  const handleChangeRole = async () => {
    if (!selectedUser) return

    const updatedUsers = users.map((user) => (user.id === selectedUser.id ? { ...user, role: newRole } : user))
    setUsers(updatedUsers)
    setShowRoleDialog(false)
    toast({
      title: "Role Updated",
      description: `${selectedUser.name}'s role has been changed to ${newRole}`,
    })
  }

  const handleSuspendUser = async () => {
    if (!selectedUser) return

    const updatedUsers = users.map((user) => (user.id === selectedUser.id ? { ...user, status: "suspended" } : user))
    setUsers(updatedUsers)
    setShowSuspendDialog(false)
    toast({
      title: "User Suspended",
      description: `${selectedUser.name} has been suspended`,
      variant: "destructive",
    })
  }

  const handleViewDetails = (user: User) => {
    toast({
      title: "User Details",
      description: `${user.name} - ${user.email} - Joined: ${user.joinedDate}`,
    })
  }

  const handleViewLicenses = (user: User) => {
    toast({
      title: "User Licenses",
      description: `${user.name} has ${user.licensesCount} active license(s)`,
    })
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-purple-600">Admin</Badge>
      case "reviewer":
        return <Badge className="bg-blue-600">Reviewer</Badge>
      case "applicant":
        return <Badge variant="outline">Applicant</Badge>
      default:
        return <Badge variant="outline">{role}</Badge>
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-emerald-600">Active</Badge>
      case "suspended":
        return <Badge variant="destructive">Suspended</Badge>
      case "pending":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
            Pending
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    const matchesStatus = statusFilter === "all" || user.status === statusFilter
    return matchesSearch && matchesRole && matchesStatus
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
                <h1 className="text-xl font-bold text-slate-900">User Management</h1>
                <p className="text-sm text-slate-600">Manage system users and permissions</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                    <DialogDescription>Enter the email address for the new user</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="user-email">Email Address</Label>
                      <Input
                        id="user-email"
                        type="email"
                        placeholder="user@example.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                      />
                    </div>
                    <Button onClick={handleAddUser} className="w-full">
                      Add User
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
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
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filter Users</CardTitle>
            <CardDescription>Search and filter users by various criteria</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by name, email, or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="applicant">Applicant</SelectItem>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {loading ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Search className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Loading users...</p>
              </CardContent>
            </Card>
          ) : filteredUsers.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Search className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No users found matching your criteria</p>
              </CardContent>
            </Card>
          ) : filteredUsers.map((user) => (
            <Card key={user.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-lg">
                        {user.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-semibold text-slate-900">{user.name}</h3>
                          {getRoleBadge(user.role)}
                          {getStatusBadge(user.status)}
                        </div>
                        <p className="text-sm text-slate-600">{user.id}</p>
                      </div>
                    </div>
                    <div className="grid gap-2 text-sm ml-15">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600">{user.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600">{user.phone}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-slate-600">
                          <span className="font-medium">Joined:</span> {new Date(user.joinedDate).toLocaleDateString()}
                        </span>
                        <span className="text-slate-600">
                          <span className="font-medium">Licenses:</span> {user.licensesCount}
                        </span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => {
                          setSelectedUser(user)
                          setNewRole(user.role)
                          setShowRoleDialog(true)
                        }}
                      >
                        <Shield className="h-4 w-4 mr-2" />
                        Change Role
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleViewDetails(user)}>View Details</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleViewLicenses(user)}>View Licenses</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          setSelectedUser(user)
                          setShowSuspendDialog(true)
                        }}
                      >
                        <Ban className="h-4 w-4 mr-2" />
                        Suspend User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {!loading && filteredUsers.length === 0 && null}
      </main>

      {/* Change Role Dialog */}
      <Dialog open={showRoleDialog} onOpenChange={setShowRoleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>Select a new role for {selectedUser?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="role-select">New Role</Label>
              <Select value={newRole} onValueChange={(value: any) => setNewRole(value)}>
                <SelectTrigger id="role-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="applicant">Applicant</SelectItem>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleChangeRole} className="w-full">
              Update Role
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Suspend User Confirmation Dialog */}
      <AlertDialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <AlertDialogContent>
          <AlertDialogTitle>Suspend User</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to suspend {selectedUser?.name}? They will not be able to access the system.
          </AlertDialogDescription>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSuspendUser} className="bg-red-600">
              Suspend
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
