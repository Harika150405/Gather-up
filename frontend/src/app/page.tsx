import CustomFeed from '@/components/homepage/CustomFeed'
import GeneralFeed from '@/components/homepage/GeneralFeed'
import FeedTabs from '@/components/homepage/FeedTabs'
import { buttonVariants } from '@/components/ui/Button'
import { getAuthSession } from '@/lib/auth'
import { Home as HomeIcon } from 'lucide-react'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function Home({
  searchParams,
}: {
  searchParams: { type?: string }
}) {
  const session = await getAuthSession()
  const type = searchParams.type || 'global'

  return (
    <div className='max-w-7xl mx-auto'>
      {/* 🚀 Welcome & Hero Banner */}
      <div className='relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 md:p-8 text-white shadow-lg shadow-indigo-600/10 mb-8 border border-white/10'>
        <div className='absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl'></div>
        <div className='absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-white/10 blur-2xl'></div>
        <div className='relative z-10 max-w-2xl'>
          <h2 className='text-2xl md:text-3xl font-extrabold tracking-tight mb-2'>
            {session?.user?.name ? `Welcome back, ${session.user.name}! 👋` : 'Welcome to GatherUp! 🌐'}
          </h2>
          <p className='text-sm md:text-base text-indigo-100 font-medium leading-relaxed max-w-xl'>
            Join communities, share your thoughts, and explore topics that interest you. Switch between Global and Following feeds below!
          </p>
        </div>
      </div>

      <div className='flex items-center justify-between mb-2 flex-wrap gap-4'>
        <h1 className='font-extrabold text-3xl md:text-4xl text-zinc-900 tracking-tight'>Your timeline</h1>
        {/* 🌍 Tabs */}
        <Suspense fallback={<div className='h-10 w-48 bg-zinc-100 animate-pulse rounded-xl' />}>
          <FeedTabs />
        </Suspense>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-y-4 md:gap-x-6 py-2'>
        
        {/* ✅ FEED SECTION */}
        <div className='col-span-2'>
          {type === 'following' && session ? (
            // @ts-expect-error server component
            <CustomFeed />
          ) : (
            // @ts-expect-error server component
            <GeneralFeed />
          )}

          {type === 'following' && !session && (
            <div className='bg-zinc-50 border border-dashed border-zinc-200 rounded-xl p-8 text-center not-prose mt-4'>
              <p className='text-sm text-zinc-500 font-medium'>
                Please log in to see posts from communities you follow.
              </p>
            </div>
          )}
        </div>

        {/* ✅ SIDEBAR SECTION */}
        <div className='overflow-hidden h-fit rounded-2xl border border-zinc-200 shadow-sm order-first md:order-last bg-white p-6'>
          <div className='flex items-center gap-2 border-b border-zinc-100 pb-4 mb-4'>
            <div className='h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-sm'>
              <HomeIcon className='h-4 w-4' />
            </div>
            <div>
              <p className='font-bold text-zinc-900 text-sm'>Feed Control</p>
              <p className='text-xs text-zinc-400 font-medium'>Manage your workspace feeds</p>
            </div>
          </div>

          <div className='space-y-5'>
            <div className='text-zinc-500 text-xs font-medium leading-relaxed'>
              Explore public communities globally, or switch to your Following feed to focus on communities you subscribed to.
            </div>

            {/* ✅ YOUR COMMUNITIES & EXPLORE */}
            <div>
              {/* @ts-expect-error server component */}
              <Sidebar />
            </div>

            <Link
              className={buttonVariants({
                className: 'w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl py-3 shadow-md shadow-indigo-600/10 transition-colors',
              })}
              href={`/r/create`}
            >
              Create Community
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}