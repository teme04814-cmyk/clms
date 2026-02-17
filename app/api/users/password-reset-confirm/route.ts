import { NextRequest } from "next/server"
import { DJANGO_ENDPOINTS } from "@/lib/config/django-api"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const payload = {
      uid: String(body?.uid || ""),
      token: String(body?.token || ""),
      new_password: String(body?.new_password || ""),
      new_password_confirm: String(body?.new_password_confirm || ""),
    }
    const resp = await fetch(DJANGO_ENDPOINTS.auth.passwordResetConfirm, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    })
    const data = await resp.json().catch(async () => {
      const txt = await resp.text().catch(() => "")
      return { detail: txt }
    })
    return new Response(JSON.stringify(data), { status: resp.status, headers: { "Content-Type": "application/json" } })
  } catch (e: any) {
    const msg = e?.message || "Password reset confirm failed"
    return new Response(JSON.stringify({ detail: msg }), { status: 500, headers: { "Content-Type": "application/json" } })
  }
}
