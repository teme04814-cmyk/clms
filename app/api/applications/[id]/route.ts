import { proxyToDjango } from '@/lib/api/django-proxy'

export async function GET(request: Request, { params }: { params: { id: string } }) {
  return proxyToDjango(request, `/api/applications/${params.id}/`)
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  return proxyToDjango(request, `/api/applications/${params.id}/`)
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  return proxyToDjango(request, `/api/applications/${params.id}/`)
}
