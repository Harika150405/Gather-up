import { getAuthSession } from '@/lib/auth'
import PostFeed from '../PostFeed'
import { notFound } from 'next/navigation'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

const CustomFeed = async () => {
  const session = await getAuthSession()

  // only rendered if session exists, so this will not happen
  if (!session) return notFound()

  try {
    const res = await fetch(`${BACKEND_API_URL}/api/posts?limit=4&page=1&type=following`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
        'x-user-id': session.user.id,
      },
      cache: 'no-store'
    })

    const posts = res.ok ? await res.json() : []

    return (
      <PostFeed
        initialPosts={posts}
        feedType="following"
      />
    )
  } catch (error) {
    console.error('Error fetching custom feed:', error)
    return <PostFeed initialPosts={[]} feedType="following" />
  }
}

export default CustomFeed

