import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const session = await getAuthSession()

  try {
    const limit = url.searchParams.get('limit') || '4'
    const page = url.searchParams.get('page') || '1'
    const subredditName = url.searchParams.get('subredditName') || ''
    const type = url.searchParams.get('type') || ''

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
    }

    if (session?.user?.id) {
      headers['x-user-id'] = session.user.id
    }

    const res = await fetch(
      `${BACKEND_API_URL}/api/posts?limit=${limit}&page=${page}&subredditName=${subredditName}&type=${type}`,
      { headers }
    )

    if (!res.ok) {
      return new Response('Could not fetch posts', { status: res.status })
    }

    const posts = await res.json()
    return new Response(JSON.stringify(posts))
  } catch (error) {
    return new Response('Could not fetch posts', { status: 500 })
  }
}

