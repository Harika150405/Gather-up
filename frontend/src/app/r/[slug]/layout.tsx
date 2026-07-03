import SubscribeLeaveToggle from '@/components/SubscribeLeaveToggle'
import ToFeedButton from '@/components/ToFeedButton'
import { buttonVariants } from '@/components/ui/Button'
import { getAuthSession } from '@/lib/auth'
import { format } from 'date-fns'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'GatherUp',
  description: 'A community platform built with Next.js and TypeScript.',
}

const Layout = async ({
  children,
  params: { slug },
}: {
  children: ReactNode
  params: { slug: string }
}) => {
  const session = await getAuthSession()

  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  const headers: Record<string, string> = {
    'Authorization': `Bearer ${BACKEND_API_SECRET}`,
  }
  if (session?.user?.id) {
    headers['x-user-id'] = session.user.id
  }

  let subreddit: any = null
  let isSubscribed = false
  let memberCount = 0

  if (slug === 'global') {
    subreddit = {
      name: 'global',
      createdAt: new Date('2026-01-01').toISOString(),
      creatorId: null,
    }
  } else {
    try {
      const res = await fetch(`${BACKEND_API_URL}/api/subreddits/by-name?name=${slug}`, {
        headers,
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        subreddit = data.subreddit
        isSubscribed = data.isSubscribed
        memberCount = data.memberCount
      }
    } catch (error) {
      console.error('Error fetching subreddit layout:', error)
    }
  }

  if (!subreddit) return notFound()

  return (
    <div className='sm:container max-w-7xl mx-auto h-full pt-12'>
      <div>
        <ToFeedButton />

        <div className='grid grid-cols-1 md:grid-cols-3 gap-y-4 md:gap-x-4 py-6'>
          <ul className='flex flex-col col-span-2 space-y-6'>{children}</ul>

          {/* info sidebar */}
          <div className='overflow-hidden h-fit rounded-lg border border-gray-200 order-first md:order-last'>
            <div className='px-6 py-4'>
              <p className='font-semibold py-3'>About {subreddit.name === 'global' ? 'Global Feed' : `r/${subreddit.name}`}</p>
            </div>
            <dl className='divide-y divide-gray-100 px-6 py-4 text-sm leading-6 bg-white'>
              <div className='flex justify-between gap-x-4 py-3'>
                <dt className='text-gray-500'>Created</dt>
                <dd className='text-gray-700'>
                  <time dateTime={new Date(subreddit.createdAt).toDateString()}>
                    {format(new Date(subreddit.createdAt), 'MMMM d, yyyy')}
                  </time>
                </dd>
              </div>
              {subreddit.name !== 'global' && (
                <div className='flex justify-between gap-x-4 py-3'>
                  <dt className='text-gray-500'>Members</dt>
                  <dd className='flex items-start gap-x-2'>
                    <div className='text-gray-900'>{memberCount}</div>
                  </dd>
                </div>
              )}
              {subreddit.name !== 'global' && subreddit.creatorId === session?.user?.id ? (
                <div className='flex justify-between gap-x-4 py-3'>
                  <dt className='text-gray-500'>You created this community</dt>
                </div>
              ) : null}

              {subreddit.name !== 'global' && subreddit.creatorId !== session?.user?.id ? (
                <SubscribeLeaveToggle
                  isSubscribed={isSubscribed}
                  subredditId={subreddit.id}
                  subredditName={subreddit.name}
                />
              ) : null}
              {subreddit.name !== 'global' && (
                <Link
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'w-full mb-6',
                  })}
                  href={`r/${slug}/submit`}>
                  Create Post
                </Link>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Layout
