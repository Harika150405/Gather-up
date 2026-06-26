import PostFeed from '../PostFeed'

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

const GeneralFeed = async () => {
  try {
    const res = await fetch(`${BACKEND_API_URL}/api/posts?limit=4&page=1&type=global`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      },
      cache: 'no-store'
    })

    const posts = res.ok ? await res.json() : []
    return <PostFeed initialPosts={posts} feedType='global' />
  } catch (error) {
    console.error('Error fetching general feed:', error)
    return <PostFeed initialPosts={[]} feedType='global' />
  }
}

export default GeneralFeed

