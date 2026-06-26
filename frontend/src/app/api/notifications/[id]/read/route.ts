import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getAuthSession()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      'x-user-id': session.user.id,
    }

    const res = await fetch(`${BACKEND_API_URL}/api/notifications/${params.id}/read`, {
      method: 'POST',
      headers,
    })

    if (!res.ok) {
      return new Response('Could not mark notification as read', { status: res.status })
    }

    const data = await res.json()
    return new Response(JSON.stringify(data))
  } catch (error) {
    return new Response('Could not mark notification as read', { status: 500 })
  }
}
