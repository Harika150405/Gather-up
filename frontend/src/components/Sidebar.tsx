import { getAuthSession } from '@/lib/auth'
import Link from 'next/link'
import { Compass, Heart } from 'lucide-react'

const Sidebar = async () => {
  const session = await getAuthSession()

  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  let subscriptions: any[] = []
  let allSubreddits: any[] = []

  try {
    // 1. Fetch all subreddits
    const allSubsRes = await fetch(`${BACKEND_API_URL}/api/subreddits`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      },
      cache: 'no-store',
    })
    allSubreddits = allSubsRes.ok ? await allSubsRes.json() : []

    // 2. Fetch subscriptions if user is logged in
    if (session?.user?.id) {
      const res = await fetch(`${BACKEND_API_URL}/api/users/subscriptions`, {
        headers: {
          'Authorization': `Bearer ${BACKEND_API_SECRET}`,
          'x-user-id': session.user.id,
        },
        cache: 'no-store',
      })
      subscriptions = res.ok ? await res.json() : []
    }
  } catch (error) {
    console.error('Error fetching sidebar data:', error)
  }

  const subscribedSubredditIds = new Set(subscriptions.map((sub) => sub.subreddit.id))
  
  // Communities the user is NOT subscribed to
  const exploreSubreddits = allSubreddits.filter((sub) => !subscribedSubredditIds.has(sub.id))

  return (
    <div className="space-y-6 not-prose">
      {/* 📂 SECTION 1: USER SUBSCRIPTIONS */}
      {session?.user && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 border-b border-zinc-100 pb-2 mb-2">
            <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Your Communities ({subscriptions.length})
            </span>
          </div>

          {subscriptions.length === 0 ? (
            <p className="text-xs text-zinc-400 font-medium pl-1">
              You haven&apos;t joined any communities yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {subscriptions.map((sub) => (
                <li key={sub.subreddit.id}>
                  <Link
                    href={`/r/${sub.subreddit.name}`}
                    className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-zinc-50 transition-colors group"
                  >
                    <div className="h-6 w-6 rounded-md bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white uppercase shadow-sm group-hover:scale-105 transition-transform">
                      {sub.subreddit.name.substring(0, 2)}
                    </div>
                    <span className="text-sm font-semibold text-zinc-700 group-hover:text-indigo-600 transition-colors">
                      r/{sub.subreddit.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* 🧭 SECTION 2: EXPLORE NEW COMMUNITIES */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 border-b border-zinc-100 pb-2 mb-2">
          <Compass className="h-4 w-4 text-indigo-500" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Explore Communities ({exploreSubreddits.length})
          </span>
        </div>

        {exploreSubreddits.length === 0 ? (
          <p className="text-xs text-zinc-400 font-medium pl-1">
            No new communities to explore right now.
          </p>
        ) : (
          <ul className="space-y-2">
            {exploreSubreddits.map((sub) => (
              <li key={sub.id}>
                <Link
                  href={`/r/${sub.name}`}
                  className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-zinc-50 transition-colors group"
                >
                  <div className="h-6 w-6 rounded-md bg-gradient-to-br from-zinc-400 to-zinc-500 flex items-center justify-center text-[10px] font-bold text-white uppercase shadow-sm group-hover:scale-105 transition-transform">
                    {sub.name.substring(0, 2)}
                  </div>
                  <span className="text-sm font-semibold text-zinc-600 group-hover:text-indigo-600 transition-colors">
                    r/{sub.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default Sidebar