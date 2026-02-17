import { NextRequest } from "next/server"
import { DJANGO_ENDPOINTS } from "@/lib/config/django-api"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = String(body?.email || "")
    const resp = await fetch(DJANGO_ENDPOINTS.auth.forgotPassword, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      cache: "no-store",
    })
    const data = await resp.json().catch(async () => {
      const txt = await resp.text().catch(() => "")
      return { detail: txt }
    })
    return new Response(JSON.stringify(data), { status: resp.status, headers: { "Content-Type": "application/json" } })
  } catch (e: any) {
    const msg = e?.message || "Password reset request failed"
    return new Response(JSON.stringify({ detail: msg }), { status: 500, headers: { "Content-Type": "application/json" } })
  }
}
