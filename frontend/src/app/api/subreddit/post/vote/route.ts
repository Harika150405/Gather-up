import { getAuthSession } from '@/lib/auth'
import { redis } from '@/lib/redis'
import { PostVoteValidator } from '@/lib/validators/vote'
import { CachedPost } from '@/types/redis'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'
const CACHE_AFTER_UPVOTES = 1

export async function PATCH(req: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await req.json()
    const { postId, voteType } = PostVoteValidator.parse(body)

    // Call Express to vote on post
    const res = await fetch(`${BACKEND_API_URL}/api/posts/${postId}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
        'x-user-id': session.user.id,
      },
      body: JSON.stringify({ voteType }),
    })

    if (!res.ok) {
      const text = await res.text()
      return new Response(text, { status: res.status })
    }

    // Fetch the post from Express backend to update Redis cache
    const postRes = await fetch(`${BACKEND_API_URL}/api/posts/${postId}`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      }
    })

    if (postRes.ok) {
      const post = await postRes.json()
      const votesAmt = post.votes.reduce((acc: number, vote: any) => {
        if (vote.type === 'UP') return acc + 1
        if (vote.type === 'DOWN') return acc - 1
        return acc
      }, 0)

      if (votesAmt >= CACHE_AFTER_UPVOTES) {
        const cachePayload: CachedPost = {
          authorUsername: post.author.username ?? '',
          content: JSON.stringify(post.content),
          id: post.id,
          title: post.title,
          currentVote: voteType,
          createdAt: post.createdAt,
        }
        redis.hset(`post:${postId}`, cachePayload).catch((err) => {
          console.error('Redis cache set failed in background:', err)
        })
      } else {
        // Remove from cache if votes dropped
        redis.hdel(`post:${postId}`, 'id', 'authorUsername', 'content', 'title', 'currentVote', 'createdAt').catch((err) => {
          console.error('Redis cache del failed in background:', err)
        })
      }
    }

    return new Response('OK')
  } catch (error: any) {
    return new Response('Could not register vote', { status: 500 })
  }
}

