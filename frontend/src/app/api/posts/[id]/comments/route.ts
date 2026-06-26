import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
    }

    const res = await fetch(`${BACKEND_API_URL}/api/posts/${params.id}/comments`, {
      headers,
      cache: 'no-store',
    })

    if (!res.ok) {
      return new Response('Could not fetch comments', { status: res.status })
    }

    const data = await res.json()
    return new Response(JSON.stringify(data))
  } catch (error) {
    return new Response('Could not fetch comments', { status: 500 })
  }
}
