import { NextRequest } from "next/server"

export async function GET(req: NextRequest) {
  const urlObj = new URL(req.url)
  const target = urlObj.searchParams.get("url")
  if (!target) {
    return new Response("missing url", { status: 400 })
  }
  const headers = new Headers()
  const auth = req.headers.get("authorization")
  if (auth) headers.set("Authorization", auth)
  const cookie = req.headers.get("cookie")
  if (cookie) headers.set("Cookie", cookie)
  const accept = req.headers.get("accept")
  if (accept) headers.set("Accept", accept)
  const resp = await fetch(target, { headers, cache: "no-store", credentials: "include" })
  if (!resp.ok) {
    const text = await resp.text().catch(() => "")
    return new Response(text || "fetch failed", { status: resp.status })
  }
  const ct = resp.headers.get("content-type") || "application/octet-stream"
  const buf = await resp.arrayBuffer()
  return new Response(buf, { status: 200, headers: { "Content-Type": ct } })
}
