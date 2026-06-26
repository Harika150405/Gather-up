import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const session = await getAuthSession()

  try {
    const category = url.searchParams.get('category') || ''
    const status = url.searchParams.get('status') || ''

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
    }

    if (session?.user?.id) {
      headers['x-user-id'] = session.user.id
    }

    const res = await fetch(
      `${BACKEND_API_URL}/api/discussions?category=${category}&status=${status}`,
      { headers, cache: 'no-store' }
    )

    if (!res.ok) {
      return new Response('Could not fetch discussions', { status: res.status })
    }

    const data = await res.json()
    return new Response(JSON.stringify(data))
  } catch (error) {
    return new Response('Could not fetch discussions', { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await req.json()

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      'x-user-id': session.user.id,
    }

    const res = await fetch(`${BACKEND_API_URL}/api/discussions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errorText = await res.text()
      return new Response(errorText, { status: res.status })
    }

    const data = await res.json()
    return new Response(JSON.stringify(data))
  } catch (error) {
    return new Response('Could not create discussion', { status: 500 })
  }
}
