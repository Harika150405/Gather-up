'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios, { AxiosError } from 'axios'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import {
  Calendar,
  Users,
  Trash2,
  Edit,
  Clock,
  ArrowLeft,
  ShieldAlert,
  Loader2,
  UserCheck,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { UserAvatar } from '@/components/UserAvatar'
import DiscussionChat from '@/components/discussions/DiscussionChat'
import CreateDiscussionModal from '@/components/discussions/CreateDiscussionModal'
import { toast } from '@/hooks/use-toast'
import { useCustomToasts } from '@/hooks/use-custom-toasts'
import CountdownTimer from '@/components/discussions/CountdownTimer'
import { cn } from '@/lib/utils'

interface User {
  id: string
  name: string | null
  email?: string | null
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
  postId: string | null
  attendees: {
    joinedAt: string
    user: User
  }[]
  attendeeCount: number
  isRSVPd: boolean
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

export default function DiscussionDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const router = useRouter()
  const { data: session } = useSession()
  const { loginToast } = useCustomToasts()
  const queryClient = useQueryClient()
  const [isEditOpen, setIsEditOpen] = useState(false)

  // 1. Fetch Discussion Details
  const { data: discussion, isLoading, error } = useQuery<Discussion>({
    queryKey: ['discussion', params.id],
    queryFn: async () => {
      const { data } = await axios.get(`/api/discussions/${params.id}`)
      return data
    },
  })

  // 2. RSVP Join/Leave Mutation
  const { mutate: toggleRsvp, isLoading: isRsvping } = useMutation({
    mutationFn: async () => {
      const { data } = await axios.post(`/api/discussions/${params.id}/rsvp`)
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
        description: 'Failed to update your reservation.',
        variant: 'destructive',
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['discussion', params.id])
      queryClient.invalidateQueries(['discussions'])
      toast({
        description: data.joined
          ? 'You have RSVPd to this discussion!'
          : 'You cancelled your RSVP to this discussion.',
      })
    },
  })

  // 3. Delete Discussion Mutation
  const { mutate: deleteDiscussion, isLoading: isDeleting } = useMutation({
    mutationFn: async () => {
      await axios.delete(`/api/discussions/${params.id}`)
    },
    onError: () => {
      toast({
        title: 'Error deleting event',
        description: 'Failed to delete this scheduled discussion.',
        variant: 'destructive',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['discussions'])
      toast({
        description: 'Discussion deleted successfully.',
      })
      router.push('/discussions')
      router.refresh()
    },
  })

  if (isLoading) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-2'>
        <Loader2 className='h-8 w-8 animate-spin text-indigo-600' />
        <p className='text-xs font-semibold'>Loading discussion details...</p>
      </div>
    )
  }

  if (error || !discussion) {
    return (
      <div className='text-center py-20 max-w-xl mx-auto p-8 bg-white rounded-3xl border border-slate-100 shadow-sm'>
        <ShieldAlert className='h-12 w-12 text-red-500 mx-auto stroke-[1.5]' />
        <h3 className='font-bold text-slate-800 mt-4 text-base'>Event Not Found</h3>
        <p className='text-xs text-slate-500 mt-2 max-w-[280px] mx-auto leading-relaxed'>
          This scheduled discussion could not be found or may have been deleted by the host.
        </p>
        <Button onClick={() => router.push('/discussions')} className='mt-6 rounded-xl bg-indigo-600 text-white font-bold h-10'>
          Back to Discussions
        </Button>
      </div>
    )
  }

  const startDate = new Date(discussion.startTime)
  const endDate = new Date(discussion.endTime)
  const now = new Date()
  const isPast = endDate < now
  const isOngoing = startDate <= now && endDate >= now
  const isCreator = session?.user?.id === discussion.creatorId

  return (
    <div className='max-w-7xl mx-auto px-4 md:px-6 py-6 pb-20'>
      {/* ⬅️ Back Navigation Link */}
      <button
        onClick={() => router.push('/discussions')}
        className='flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors mb-6'
      >
        <ArrowLeft className='h-4 w-4' /> Back to Discussions
      </button>

      {/* 🚀 Main Header Banner */}
      <div className='relative h-60 md:h-72 w-full rounded-3xl overflow-hidden shadow-md mb-8'>
        {discussion.bannerImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={discussion.bannerImage}
            alt={discussion.title}
            className='object-cover w-full h-full'
          />
        ) : (
          <div
            className={cn(
              'w-full h-full bg-gradient-to-br flex items-center justify-center p-8 text-white relative',
              getCategoryGradient(discussion.category)
            )}
          >
            <div className='absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-white/10 blur-2xl'></div>
            <div className='absolute -left-20 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl'></div>
            <span className='font-extrabold tracking-widest text-4xl md:text-5xl uppercase opacity-20 select-none'>
              {discussion.category}
            </span>
          </div>
        )}
        {/* Category Tag Overlay */}
        <span className='absolute top-4 left-4 bg-white/95 backdrop-blur-sm text-slate-800 text-[10px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-sm border border-white/20'>
          {discussion.category}
        </span>
      </div>

      {/* Grid Layout depending on Event State */}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
        {/* ========================================================
            LEFT/MAIN COLUMN: Event Details, Host Info, Attendees
            ======================================================== */}
        <div className={cn('space-y-6', (isOngoing || isPast) ? 'lg:col-span-1' : 'lg:col-span-2')}>
          
          {/* Card Info Board */}
          <div className='bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6'>
            <div className='space-y-4'>
              <h1 className='text-xl md:text-3xl font-extrabold text-slate-800 tracking-tight leading-tight'>
                {discussion.title}
              </h1>

              {/* Timing Grid */}
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold text-slate-500 pt-2'>
                <div className='flex items-center gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100/50'>
                  <Calendar className='h-4 w-4 text-indigo-500 shrink-0' />
                  <div>
                    <p className='text-[10px] text-slate-400 font-bold uppercase tracking-wider'>Date</p>
                    <p className='text-slate-700 font-bold mt-0.5'>{format(startDate, 'EEEE, MMMM d, yyyy')}</p>
                  </div>
                </div>

                <div className='flex items-center gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100/50'>
                  <Clock className='h-4 w-4 text-indigo-500 shrink-0' />
                  <div>
                    <p className='text-[10px] text-slate-400 font-bold uppercase tracking-wider'>Time Range</p>
                    <p className='text-slate-700 font-bold mt-0.5'>
                      {format(startDate, 'h:mm a')} - {format(endDate, 'h:mm a')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Description Details */}
            <div className='space-y-2 pt-2 border-t border-slate-50'>
              <h2 className='text-xs font-bold uppercase tracking-wider text-slate-400'>
                About this Event / Agenda
              </h2>
              <p className='text-sm text-slate-600 leading-relaxed break-words whitespace-pre-line'>
                {discussion.description}
              </p>
            </div>

            {/* Host Details */}
            <div className='flex items-center justify-between p-4 bg-slate-50/70 border border-slate-100 rounded-2xl'>
              <div className='flex items-center gap-3 min-w-0'>
                <UserAvatar
                  user={{
                    name: discussion.creator.name || null,
                    image: discussion.creator.image || null,
                  }}
                  className='h-9 w-9 shadow-sm'
                />
                <div className='min-w-0 leading-none'>
                  <p className='text-[10px] text-slate-400 font-bold uppercase tracking-wider'>Host</p>
                  <p className='text-sm text-slate-700 font-bold truncate mt-0.5'>
                    u/{discussion.creator.username || 'user'}
                  </p>
                </div>
              </div>
              
              {discussion.creator.email && (
                <span className='text-[11px] font-semibold text-slate-400 pr-2 hidden sm:block'>
                  {discussion.creator.email}
                </span>
              )}
            </div>

            {/* Access Control Action Buttons (Edit / Delete) */}
            {isCreator && (
              <div className='flex items-center gap-2.5 pt-4 border-t border-slate-50'>
                <Button
                  onClick={() => setIsEditOpen(true)}
                  variant='outline'
                  size='sm'
                  className='flex-1 rounded-xl text-xs font-bold border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 h-10 select-none'
                >
                  <Edit className='h-4 w-4 text-indigo-500' /> Edit Details
                </Button>
                <Button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this discussion event?')) {
                      deleteDiscussion()
                    }
                  }}
                  disabled={isDeleting}
                  variant='destructive'
                  size='sm'
                  className='flex-1 rounded-xl text-xs font-bold flex items-center gap-1.5 h-10 select-none'
                >
                  {isDeleting ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : (
                    <>
                      <Trash2 className='h-4 w-4' /> Delete Event
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Attendees List Board */}
          <div className='bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4'>
            <div className='flex items-center justify-between border-b border-slate-50 pb-3'>
              <h2 className='text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5'>
                <Users className='h-4 w-4 text-slate-400' /> Attendees ({discussion.attendeeCount})
              </h2>
            </div>

            {discussion.attendees.length === 0 ? (
              <p className='text-xs text-slate-400 font-medium py-2 pl-1'>
                No attendees have RSVPd yet. Be the first to join!
              </p>
            ) : (
              <ul className='grid grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1'>
                {discussion.attendees.map((attendee) => (
                  <li
                    key={attendee.user.id}
                    className='flex items-center gap-2.5 p-1.5 rounded-xl bg-slate-50 border border-slate-100/50 hover:bg-slate-100/50 transition-colors'
                  >
                    <UserAvatar
                      user={{
                        name: attendee.user.name || null,
                        image: attendee.user.image || null,
                      }}
                      className='h-6.5 w-6.5'
                    />
                    <span className='text-xs font-semibold text-slate-700 truncate min-w-0'>
                      u/{attendee.user.username || 'user'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ========================================================
            RIGHT COLUMN: State-based Actions or Live Chat room
            ======================================================== */}
        <div className={cn('space-y-6', (isOngoing || isPast) ? 'lg:col-span-2' : 'lg:col-span-1')}>
          
          {/* Upcoming Event Details view (Show timer and RSVP box) */}
          {!isOngoing && !isPast && (
            <div className='bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6 flex flex-col items-center text-center'>
              <div className='space-y-2 w-full'>
                <h3 className='font-extrabold text-slate-800 text-base'>Event starts in:</h3>
                <div className='flex justify-center pt-2'>
                  <CountdownTimer targetDate={discussion.startTime} />
                </div>
              </div>

              <div className='w-full pt-4 border-t border-slate-50 space-y-4'>
                <p className='text-xs text-slate-500 leading-relaxed px-4'>
                  Join this discussion event to receive automatic alerts in your inbox 15 minutes before the start time.
                </p>

                <Button
                  onClick={() => toggleRsvp()}
                  disabled={isRsvping}
                  variant={discussion.isRSVPd ? 'subtle' : 'default'}
                  className={cn(
                    'w-full py-3 rounded-2xl font-bold text-sm h-11 transition-all select-none shadow-md',
                    !discussion.isRSVPd
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/10'
                      : 'bg-indigo-50 border border-indigo-200/50 text-indigo-600 hover:bg-indigo-100/50'
                  )}
                >
                  {isRsvping ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : discussion.isRSVPd ? (
                    <>
                      <UserCheck className='h-4.5 w-4.5 mr-1.5 text-indigo-600' />
                      RSVP Registered (Joined)
                    </>
                  ) : (
                    'RSVP / Join Discussion'
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Ongoing or Past Event Details view (Show Live Discussion Chat) */}
          {(isOngoing || isPast) && (
            <div className='space-y-3.5'>
              <div className='flex items-center justify-between'>
                <h2 className='text-sm font-extrabold text-slate-800 tracking-tight flex items-center gap-1.5'>
                  💬 Live Discussion Room
                </h2>
                {isOngoing && (
                  <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white shadow-sm animate-pulse uppercase tracking-wider'>
                    Live Now
                  </span>
                )}
                {isPast && (
                  <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500 text-white shadow-sm uppercase tracking-wider'>
                    Read Only
                  </span>
                )}
              </div>

              {/* Chat Thread Component */}
              {discussion.postId ? (
                <DiscussionChat
                  postId={discussion.postId}
                  currentUserId={session?.user?.id || null}
                  isPast={isPast}
                  isOngoing={isOngoing}
                />
              ) : (
                <div className='flex flex-col items-center justify-center p-8 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl h-80 gap-2 shadow-inner'>
                  <Loader2 className='h-6 w-6 animate-spin text-indigo-500' />
                  <p className='text-xs font-semibold'>Setting up chat room thread...</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ✍️ Edit Modal Container */}
      <CreateDiscussionModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        initialData={{
          id: discussion.id,
          title: discussion.title,
          description: discussion.description,
          category: discussion.category,
          startTime: discussion.startTime,
          endTime: discussion.endTime,
          bannerImage: discussion.bannerImage,
        }}
      />
    </div>
  )
}
