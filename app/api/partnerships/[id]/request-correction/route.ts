import { proxyToDjango } from '@/lib/api/django-proxy'

export async function POST(request: Request, { params }: { params: { id: string } }) {
  return proxyToDjango(request, `/api/partnerships/${params.id}/request_correction/`)
}
