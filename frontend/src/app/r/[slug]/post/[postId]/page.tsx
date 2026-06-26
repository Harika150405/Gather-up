import CommentsSection from '@/components/CommentsSection'
import EditorOutput from '@/components/EditorOutput'
import PostVoteServer from '@/components/post-vote/PostVoteServer'
import { buttonVariants } from '@/components/ui/Button'
import { redis } from '@/lib/redis'
import { formatTimeToNow } from '@/lib/utils'
import { CachedPost } from '@/types/redis'
import { ArrowBigDown, ArrowBigUp, Loader2 } from 'lucide-react'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

interface SubRedditPostPageProps {
  params: {
    postId: string
  }
}

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  let timeoutId: NodeJS.Timeout
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
  })
  try {
    const result = await Promise.race([promise, timeoutPromise])
    clearTimeout(timeoutId!)
    return result
  } catch (error) {
    clearTimeout(timeoutId!)
    throw error
  }
}

const SubRedditPostPage = async ({ params }: SubRedditPostPageProps) => {
  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  let cachedPost: CachedPost | null = null
  try {
    const res = await withTimeout(
      redis.hgetall(`post:${params.postId}`),
      1500
    )
    if (res && typeof res === 'object' && 'id' in res) {
      cachedPost = res as CachedPost
    }
  } catch (error) {
    console.error('Error fetching from Redis cache:', error)
  }

  let post: any = null

  if (!cachedPost) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/api/posts/${params.postId}`, {
        headers: { 'Authorization': `Bearer ${BACKEND_API_SECRET}` },
        cache: 'no-store'
      })
      if (res.ok) {
        post = await res.json()
      }
    } catch (error) {
      console.error('Error fetching post details:', error)
    }
  }

  if (!post && !cachedPost) return notFound()

  return (
    <div>
      <div className='h-full flex flex-col sm:flex-row items-center sm:items-start justify-between'>
        <Suspense fallback={<PostVoteShell />}>
          {/* @ts-expect-error server component */}
          <PostVoteServer
            postId={post?.id ?? cachedPost!.id}
            getData={async () => {
              try {
                const res = await fetch(`${BACKEND_API_URL}/api/posts/${params.postId}`, {
                  headers: { 'Authorization': `Bearer ${BACKEND_API_SECRET}` },
                  cache: 'no-store'
                })
                return res.ok ? await res.json() : null
              } catch {
                return null
              }
            }}
          />
        </Suspense>

        <div className='sm:w-0 w-full flex-1 bg-white p-4 rounded-sm'>
          <p className='max-h-40 mt-1 truncate text-xs text-gray-500'>
            Posted by u/{post?.author.username ?? cachedPost!.authorUsername}{' '}
            {formatTimeToNow(new Date(post?.createdAt ?? cachedPost!.createdAt))}
          </p>
          <h1 className='text-xl font-semibold py-2 leading-6 text-gray-900'>
            {post?.title ?? cachedPost!.title}
          </h1>

          <EditorOutput content={post?.content ?? cachedPost!.content} />
          <Suspense
            fallback={
              <Loader2 className='h-5 w-5 animate-spin text-zinc-500' />
            }>
            {/* @ts-expect-error Server Component */}
            <CommentsSection postId={post?.id ?? cachedPost!.id} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

function PostVoteShell() {
  return (
    <div className='flex items-center flex-col pr-6 w-20'>
      {/* upvote */}
      <div className={buttonVariants({ variant: 'ghost' })}>
        <ArrowBigUp className='h-5 w-5 text-zinc-700' />
      </div>

      {/* score */}
      <div className='text-center py-2 font-medium text-sm text-zinc-900'>
        <Loader2 className='h-3 w-3 animate-spin' />
      </div>

      {/* downvote */}
      <div className={buttonVariants({ variant: 'ghost' })}>
        <ArrowBigDown className='h-5 w-5 text-zinc-700' />
      </div>
    </div>
  )
}

export default SubRedditPostPage
