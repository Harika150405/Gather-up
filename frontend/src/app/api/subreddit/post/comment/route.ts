import { getAuthSession } from '@/lib/auth'
import { CommentValidator } from '@/lib/validators/comment'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function PATCH(req: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await req.json()
    const { postId, text, replyToId } = CommentValidator.parse(body)

    const res = await fetch(`${BACKEND_API_URL}/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
        'x-user-id': session.user.id,
      },
      body: JSON.stringify({ text, replyToId }),
    })

    if (!res.ok) {
      const errorText = await res.text()
      return new Response(errorText, { status: res.status })
    }

    return new Response('OK')
  } catch (error: any) {
    return new Response('Could not post comment', { status: 500 })
  }
}

