import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function POST(req: Request) {
  try {
    const session = await getAuthSession()

    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await req.json()

    const res = await fetch(`${BACKEND_API_URL}/api/subreddits/unsubscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
        'x-user-id': session.user.id,
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const text = await res.text()
      try {
        const errJson = JSON.parse(text)
        return new Response(errJson.error || 'Error', { status: res.status })
      } catch {
        return new Response(text, { status: res.status })
      }
    }

    const data = await res.json()
    return new Response(data.subredditId)
  } catch (error: any) {
    return new Response('Could not unsubscribe', { status: 500 })
  }
}

