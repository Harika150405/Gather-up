import { getAuthSession } from '@/lib/auth'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession()

  try {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${BACKEND_API_SECRET}`,
    }

    if (session?.user?.id) {
      headers['x-user-id'] = session.user.id
    }

    const res = await fetch(`${BACKEND_API_URL}/api/discussions/${params.id}`, {
      headers,
      cache: 'no-store',
    })

    if (!res.ok) {
      return new Response('Discussion not found', { status: res.status })
    }

    const data = await res.json()
    return new Response(JSON.stringify(data))
  } catch (error) {
    return new Response('Could not fetch discussion', { status: 500 })
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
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

    const res = await fetch(`${BACKEND_API_URL}/api/discussions/${params.id}`, {
      method: 'PATCH',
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
    return new Response('Could not update discussion', { status: 500 })
  }
}

export async function DELETE(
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

    const res = await fetch(`${BACKEND_API_URL}/api/discussions/${params.id}`, {
      method: 'DELETE',
      headers,
    })

    if (!res.ok) {
      const errorText = await res.text()
      return new Response(errorText, { status: res.status })
    }

    return new Response('OK')
  } catch (error) {
    return new Response('Could not delete discussion', { status: 500 })
  }
}
