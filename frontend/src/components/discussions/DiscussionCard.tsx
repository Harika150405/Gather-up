'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios, { AxiosError } from 'axios'
import { format } from 'date-fns'
import { Calendar, Users, Eye, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { UserAvatar } from '@/components/UserAvatar'
import { toast } from '@/hooks/use-toast'
import { useCustomToasts } from '@/hooks/use-custom-toasts'
import CountdownTimer from './CountdownTimer'
import { cn } from '@/lib/utils'

interface User {
  id: string
  name: string | null
  image: string | null
  username: string | null
}

interface Discussion {
  id: string
  title: string
  description: string
  category: string
  bannerImage: string | null
  startTime: string
  endTime: string
  creatorId: string
  creator: User
  attendeeCount: number
  isRSVPd: boolean
}

interface DiscussionCardProps {
  discussion: Discussion
}

const getCategoryGradient = (category: string) => {
  switch (category) {
    case 'Coding':
      return 'from-indigo-600 via-purple-600 to-pink-500'
    case 'Placements':
      return 'from-emerald-500 via-teal-600 to-cyan-500'
    case 'Study':
      return 'from-amber-500 to-orange-600'
    case 'Mental Health':
      return 'from-sky-500 via-blue-600 to-indigo-600'
    default:
      return 'from-rose-500 via-pink-600 to-red-500'
  }
}

export default function DiscussionCard({ discussion }: DiscussionCardProps) {
  const queryClient = useQueryClient()
  const { loginToast } = useCustomToasts()

  const startDate = new Date(discussion.startTime)
  const endDate = new Date(discussion.endTime)
  const isPast = endDate < new Date()
  const isOngoing = startDate <= new Date() && endDate >= new Date()

  // 1. Toggle RSVP Mutation
  const { mutate: toggleRsvp, isLoading: isRsvping } = useMutation({
    mutationFn: async () => {
      const { data } = await axios.post(`/api/discussions/${discussion.id}/rsvp`)
      return data
    },
    onError: (err) => {
      if (err instanceof AxiosError) {
        if (err.response?.status === 401) {
          return loginToast()
        }
      }
      toast({
        title: 'Error updating RSVP',
        description: 'Failed to update your reservation. Please try again.',
        variant: 'destructive',
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['discussions'])
      toast({
        description: data.joined
          ? `You have joined "${discussion.title}"!`
          : `You left "${discussion.title}".`,
      })
    },
  })

  return (
    <Card className='group overflow-hidden rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full'>
      {/* Visual Header Banner */}
      <div className='relative h-32 w-full overflow-hidden shrink-0'>
        {discussion.bannerImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={discussion.bannerImage}
            alt={discussion.title}
            className='object-cover w-full h-full group-hover:scale-105 transition-transform duration-500'
          />
        ) : (
          <div
            className={cn(
              'w-full h-full bg-gradient-to-br flex items-center justify-center p-6 text-white/95 relative overflow-hidden',
              getCategoryGradient(discussion.category)
            )}
          >
            <div className='absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-white/10 blur-xl'></div>
            <div className='absolute -left-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl'></div>
            <span className='font-extrabold tracking-wider text-xl uppercase opacity-20 select-none'>
              {discussion.category}
            </span>
          </div>
        )}
        {/* Category Tag */}
        <span className='absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-slate-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-sm border border-white/20'>
          {discussion.category}
        </span>

        {/* Countdown Timer Overlay (Only for upcoming events) */}
        {!isPast && !isOngoing && (
          <div className='absolute bottom-3 right-3 z-10'>
            <CountdownTimer targetDate={discussion.startTime} />
          </div>
        )}

        {/* Ongoing badge overlay */}
        {isOngoing && (
          <div className='absolute bottom-3 right-3 z-10'>
            <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500 text-white shadow-md animate-pulse'>
              ● Live Now 🚀
            </span>
          </div>
        )}

        {/* Past badge overlay */}
        {isPast && (
          <div className='absolute bottom-3 right-3 z-10'>
            <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-500 text-white shadow-sm'>
              Past Event
            </span>
          </div>
        )}
      </div>

      {/* Card Content */}
      <CardContent className='p-5 flex-1 flex flex-col justify-between'>
        <div className='space-y-3.5'>
          {/* Calendar Date and Time */}
          <div className='flex items-center gap-2 text-slate-500 text-xs font-semibold'>
            <Calendar className='h-3.5 w-3.5 text-indigo-500' />
            <span>
              {format(startDate, 'E, MMM d')} • {format(startDate, 'h:mm a')} -{' '}
              {format(endDate, 'h:mm a')}
            </span>
          </div>

          {/* Title */}
          <Link href={`/discussions/${discussion.id}`}>
            <h3 className='font-bold text-slate-800 text-base leading-snug group-hover:text-indigo-600 transition-colors line-clamp-2'>
              {discussion.title}
            </h3>
          </Link>

          {/* Description Snippet */}
          <p className='text-xs text-slate-500 line-clamp-3 leading-relaxed'>
            {discussion.description}
          </p>
        </div>

        {/* Footer Details */}
        <div className='pt-5 border-t border-slate-50 mt-5 flex items-center justify-between gap-4 shrink-0'>
          {/* Creator Profile */}
          <div className='flex items-center gap-2 min-w-0'>
            <UserAvatar
              user={{
                name: discussion.creator.name || null,
                image: discussion.creator.image || null,
              }}
              className='h-7 w-7'
            />
            <div className='min-w-0 leading-none'>
              <p className='text-[10px] text-slate-400 font-semibold uppercase tracking-wider'>
                Host
              </p>
              <p className='text-xs text-slate-600 font-bold truncate max-w-[100px]'>
                u/{discussion.creator.username || 'user'}
              </p>
            </div>
          </div>

          {/* Attendees Counter */}
          <div className='flex items-center gap-1 text-slate-500 text-xs font-semibold shrink-0'>
            <Users className='h-4 w-4 text-slate-400' />
            <span>{discussion.attendeeCount} going</span>
          </div>
        </div>

        {/* Buttons section */}
        <div className='flex items-center gap-2 mt-4 pt-1 shrink-0'>
          {/* RSVP Button */}
          {!isPast ? (
            <Button
              variant={discussion.isRSVPd ? 'subtle' : 'default'}
              size='sm'
              className={cn(
                'flex-1 text-xs font-bold rounded-xl h-9.5 transition-all select-none',
                !discussion.isRSVPd &&
                  'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/10'
              )}
              onClick={() => toggleRsvp()}
              disabled={isRsvping}
            >
              {discussion.isRSVPd ? 'Joined' : 'Join Discussion'}
            </Button>
          ) : (
            <div className='flex-1 h-9.5 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400 font-semibold select-none'>
              Closed
            </div>
          )}

          {/* Detail Link */}
          <Link href={`/discussions/${discussion.id}`} className='shrink-0'>
            <Button
              variant='outline'
              size='sm'
              className='rounded-xl border-slate-200 hover:bg-slate-50 h-9.5 w-9.5 p-0 flex items-center justify-center'
              aria-label='View event detail'
            >
              <ArrowRight className='h-4 w-4 text-slate-500' />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
