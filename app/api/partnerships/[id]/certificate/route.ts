import { proxyToDjango } from '@/lib/api/django-proxy'

export async function GET(request: Request, { params }: { params: { id: string } }) {
  return proxyToDjango(request, `/api/partnerships/${params.id}/certificate/`)
}
