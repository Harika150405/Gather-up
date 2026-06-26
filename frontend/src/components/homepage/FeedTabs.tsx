'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Globe, Users } from 'lucide-react'

export default function FeedTabs() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const type = searchParams.get('type') || 'global'

  return (
    <div className="flex gap-2 p-1 bg-zinc-100 rounded-xl w-fit border border-zinc-200/50 shadow-sm not-prose mb-6">
      <button
        onClick={() => router.push('/?type=global')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 select-none ${
          type === 'global'
            ? 'bg-white text-zinc-900 shadow-sm'
            : 'text-zinc-500 hover:text-zinc-900'
        }`}
      >
        <Globe className={`h-4 w-4 ${type === 'global' ? 'text-indigo-600' : ''}`} />
        Global Feed
      </button>

      <button
        onClick={() => router.push('/?type=following')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 select-none ${
          type === 'following'
            ? 'bg-white text-zinc-900 shadow-sm'
            : 'text-zinc-500 hover:text-zinc-900'
        }`}
      >
        <Users className={`h-4 w-4 ${type === 'following' ? 'text-indigo-600' : ''}`} />
        Following Feed
      </button>
    </div>
  )
}