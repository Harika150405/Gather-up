import MiniCreatePost from '@/components/MiniCreatePost'
import PostFeed from '@/components/PostFeed'
import { getAuthSession } from '@/lib/auth'
import { notFound, redirect } from 'next/navigation'

interface PageProps {
  params: {
    slug: string
  }
}

const Page = async ({ params }: PageProps) => {
  const { slug } = params

  if (slug === 'global') {
    redirect('/')
  }

  const session = await getAuthSession()

  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  let subreddit: any = null
  try {
    const res = await fetch(`${BACKEND_API_URL}/api/subreddits/by-name?name=${slug}`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      },
      cache: 'no-store'
    })
    if (res.ok) {
      const data = await res.json()
      subreddit = data.subreddit
    }
  } catch (error) {
    console.error('Error fetching subreddit:', error)
  }

  if (!subreddit) return notFound()

  return (
    <>
      <h1 className='font-bold text-3xl md:text-4xl h-14'>
        r/{subreddit.name}
      </h1>

      {/* Optional description */}
      <p className='text-zinc-500 mb-4'>
        Welcome to this community 🚀
      </p>

      <MiniCreatePost session={session} />

      <PostFeed
        initialPosts={subreddit.posts as any}
        subredditName={subreddit.name}
      />
    </>
  )
}

export default Page