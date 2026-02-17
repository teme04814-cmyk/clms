"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { authApi } from "@/lib/api/django-client"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function ResetPasswordPage() {
  const router = useRouter()
  const search = useSearchParams()

  const [uid, setUid] = useState("")
  const [token, setToken] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const qUid = search.get("uid") || ""
    const qToken = search.get("token") || ""
    if (qUid) setUid(qUid)
    if (qToken) setToken(qToken)
  }, [search])

  const validate = () => {
    if (!uid || !token) {
      setError("Reset link is missing or invalid. Enter UID and Token manually or request a new link.")
      return false
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.")
      return false
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setMessage("")
    if (!validate()) return
    setIsLoading(true)

    try {
      const resp = await authApi.passwordResetConfirm({
        uid,
        token,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      setMessage(resp?.detail || "Password has been reset successfully.")
      setTimeout(() => router.push("/login"), 1500)
    } catch (err: any) {
      setError(err?.error?.detail || err?.message || "Failed to reset password.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="px-4 pt-6 pb-4 md:p-6">
          <CardTitle>Set a new password</CardTitle>
          <CardDescription>Enter your new password to complete the reset.</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4 md:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {message && (
              <Alert variant="default">
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="uid">UID</Label>
              <Input
                id="uid"
                placeholder="e.g. MjE"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="token">Token</Label>
              <Input
                id="token"
                placeholder="Paste the reset token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="link" onClick={() => router.push('/login')}>Back to sign in</Button>
          <Button variant="link" onClick={() => router.push('/forgot-password')}>Request new link</Button>
        </CardFooter>
      </Card>
    </div>
  )
}

