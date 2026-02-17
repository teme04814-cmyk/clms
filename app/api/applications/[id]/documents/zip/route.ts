import { NextRequest } from "next/server"
import { proxyToDjango } from "@/lib/api/django-proxy"

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  return proxyToDjango(request as unknown as Request, `/api/applications/${id}/documents/zip/`)
}
