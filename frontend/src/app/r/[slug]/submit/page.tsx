import { Editor } from '@/components/Editor'
import { Button } from '@/components/ui/Button'
import { notFound } from 'next/navigation'

interface pageProps {
  params: {
    slug: string
  }
}

const page = async ({ params }: pageProps) => {
  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  let subreddit = null
  let subreddits = []

  try {
    const subRes = await fetch(`${BACKEND_API_URL}/api/subreddits/by-name?name=${params.slug}`, {
      headers: { 'Authorization': `Bearer ${BACKEND_API_SECRET}` },
      cache: 'no-store'
    })
    if (subRes.ok) {
      const data = await subRes.json()
      subreddit = data.subreddit
    }

    const allSubsRes = await fetch(`${BACKEND_API_URL}/api/subreddits`, {
      headers: { 'Authorization': `Bearer ${BACKEND_API_SECRET}` },
      cache: 'no-store'
    })
    if (allSubsRes.ok) {
      subreddits = await allSubsRes.json()
    }
  } catch (error) {
    console.error('Error loading submit page details:', error)
  }

  if (!subreddit) return notFound()

  return (
    <div className='flex flex-col items-start gap-6'>
      
      {/* Heading */}
      <div className='border-b border-gray-200 pb-5'>
        <div className='-ml-2 -mt-2 flex flex-wrap items-baseline'>
          <h3 className='ml-2 mt-2 text-base font-semibold leading-6 text-gray-900'>
            Create Post
          </h3>
          <p className='ml-2 mt-1 truncate text-sm text-gray-500'>
            in r/{params.slug}
          </p>
        </div>
      </div>

      {/* Editor Form */}
      <Editor
        subredditId={subreddit.id}
        subreddits={subreddits}
      />

      {/* Submit Button */}
      <div className='w-full flex justify-end'>
        <Button type='submit' className='w-full' form='subreddit-post-form'>
          Post
        </Button>
      </div>
    </div>
  )
}

export default page