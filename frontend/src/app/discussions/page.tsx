'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import {
  Calendar as CalendarIcon,
  Grid,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Clock,
  Sparkles,
} from 'lucide-react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  isToday,
} from 'date-fns'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import DiscussionCard from '@/components/discussions/DiscussionCard'
import CreateDiscussionModal from '@/components/discussions/CreateDiscussionModal'
import { useCustomToasts } from '@/hooks/use-custom-toasts'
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

const CATEGORIES = [
  'All',
  'Study',
  'Placements',
  'Mental Health',
  'Coding',
  'General Discussion',
]

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Coding':
      return 'bg-pink-500 text-white'
    case 'Placements':
      return 'bg-emerald-500 text-white'
    case 'Study':
      return 'bg-amber-500 text-white'
    case 'Mental Health':
      return 'bg-sky-500 text-white'
    default:
      return 'bg-rose-500 text-white'
  }
}

export default function DiscussionsPage() {
  const { data: session } = useSession()
  const { loginToast } = useCustomToasts()

  // State Management
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState<'upcoming' | 'ongoing' | 'past'>('upcoming')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  // 1. Fetch Discussions via React Query
  const { data: discussions = [], isLoading, error } = useQuery<Discussion[]>({
    queryKey: ['discussions', selectedCategory, selectedStatus],
    queryFn: async () => {
      const { data } = await axios.get('/api/discussions', {
        params: {
          category: selectedCategory,
          status: selectedStatus,
        },
      })
      return data
    },
  })

  // 2. Filter discussions by Search Query client-side
  const filteredDiscussions = useMemo(() => {
    if (!searchQuery.trim()) return discussions
    const q = searchQuery.toLowerCase()
    return discussions.filter(
      (disc) =>
        disc.title.toLowerCase().includes(q) ||
        disc.description.toLowerCase().includes(q)
    )
  }, [discussions, searchQuery])

  // 3. Open Create Modal Handler (Auth Enforced)
  const handleCreateClick = () => {
    if (!session) {
      return loginToast()
    }
    setIsCreateOpen(true)
  }

  // ==========================================
  // CALENDAR CALCULATION HELPERS
  // ==========================================
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startDayOfWeek = getDay(monthStart) // 0 is Sun, 6 is Sat

  // Padded array to align Sun-Sat grid
  const calendarCells = useMemo(() => {
    const cells = []
    // Add empty padding cells for prefix days
    for (let i = 0; i < startDayOfWeek; i++) {
      cells.push(null)
    }
    // Add month dates
    daysInMonth.forEach((day) => cells.push(day))
    return cells
  }, [daysInMonth, startDayOfWeek])

  // Query for calendar month events
  const { data: calendarEvents = [] } = useQuery<Discussion[]>({
    queryKey: ['discussions-calendar', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      // In calendar mode, we fetch all events (no status filter) to render on the month grid
      const { data } = await axios.get('/api/discussions', {
        params: { category: selectedCategory },
      })
      return data
    },
    enabled: viewMode === 'calendar',
  })

  const getDayEvents = (day: Date) => {
    return calendarEvents.filter((event) =>
      isSameDay(new Date(event.startTime), day)
    )
  }

  const navigateMonth = (direction: 'next' | 'prev') => {
    setCurrentMonth((prev) =>
      direction === 'next' ? addMonths(prev, 1) : subMonths(prev, 1)
    )
  }

  return (
    <div className='max-w-7xl mx-auto px-4 md:px-6 py-6 pb-20'>
      {/* 🚀 Top Hero Section */}
      <div className='relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900 p-8 md:p-12 text-white shadow-xl shadow-indigo-600/10 mb-10 border border-white/10'>
        <div className='absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-3xl'></div>
        <div className='absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-white/5 blur-3xl'></div>
        
        <div className='relative z-10 max-w-3xl space-y-4'>
          <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 backdrop-blur-md text-indigo-200 border border-white/10'>
            <Sparkles className='h-3.5 w-3.5' />
            Connect & Learn
          </div>
          <h1 className='text-3xl md:text-5xl font-extrabold tracking-tight leading-tight'>
            Scheduled Discussions
          </h1>
          <p className='text-sm md:text-lg text-indigo-100/90 font-medium max-w-xl leading-relaxed'>
            Participate in upcoming study circles, placement workshops, mental health circles, and live coding sessions with your peers.
          </p>

          <div className='pt-2'>
            <Button
              onClick={handleCreateClick}
              className='bg-white hover:bg-slate-50 text-indigo-950 font-bold rounded-2xl py-3 px-6 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2 group'
            >
              <Plus className='h-5 w-5 text-indigo-600 group-hover:scale-110 transition-transform' />
              Schedule Discussion
            </Button>
          </div>
        </div>
      </div>

      {/* 🛠️ Filters & Controls Board */}
      <div className='bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-8 space-y-6'>
        {/* Category selector pills */}
        <div className='space-y-3.5'>
          <h2 className='text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5'>
            <SlidersHorizontal className='h-3.5 w-3.5' /> Filter by Category
          </h2>
          <div className='flex items-center gap-2.5 flex-wrap'>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold border transition-all duration-200 select-none shadow-sm',
                  selectedCategory === cat
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-indigo-600/10'
                    : 'bg-slate-50 border-slate-200/60 text-slate-600 hover:bg-slate-100 hover:text-slate-700'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Search, Status, and View Mode row */}
        <div className='flex flex-col md:flex-row items-stretch md:items-center justify-between gap-5 pt-3 border-t border-slate-50'>
          {/* Status Tabs */}
          <div className='flex items-center gap-2 bg-slate-50 border border-slate-100 p-1.5 rounded-2xl w-fit shrink-0'>
            {(['upcoming', 'ongoing', 'past'] as const).map((status) => (
              <button
                key={status}
                onClick={() => {
                  setSelectedStatus(status)
                  setViewMode('grid') // Reset to grid view if tab clicked
                }}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold transition-all uppercase tracking-wider select-none',
                  selectedStatus === status
                    ? 'bg-white text-slate-800 shadow-sm font-extrabold border border-slate-100'
                    : 'text-slate-400 hover:text-slate-600'
                )}
              >
                {status}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className='relative flex-1 max-w-md'>
            <Search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400' />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search discussion title or details...'
              className='pl-10 pr-4 py-2.5 rounded-2xl border-slate-200 focus-visible:ring-indigo-500/20 focus-visible:ring-2 w-full text-sm'
            />
          </div>

          {/* View Mode Switcher */}
          <div className='flex items-center gap-1.5 bg-slate-50 border border-slate-100 p-1.5 rounded-2xl w-fit self-end md:self-auto shrink-0'>
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-2 rounded-xl transition-colors flex items-center justify-center',
                viewMode === 'grid'
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              )}
              title='Grid View'
            >
              <Grid className='h-4 w-4' />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={cn(
                'p-2 rounded-xl transition-colors flex items-center justify-center',
                viewMode === 'calendar'
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              )}
              title='Calendar View'
            >
              <CalendarIcon className='h-4 w-4' />
            </button>
          </div>
        </div>
      </div>

      {/* ==========================================
          VIEW MODE 1: GRID FEED
          ========================================== */}
      {viewMode === 'grid' && (
        <>
          {isLoading ? (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-12'>
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className='h-[350px] w-full rounded-2xl bg-zinc-100 animate-pulse border border-zinc-200/50'
                />
              ))}
            </div>
          ) : error ? (
            <div className='text-center py-16 bg-white rounded-3xl border border-slate-100 shadow-sm max-w-xl mx-auto p-8'>
              <span className='text-4xl'>⚠️</span>
              <h3 className='font-bold text-slate-800 mt-4 text-base'>Could not load discussions</h3>
              <p className='text-xs text-slate-500 mt-2 max-w-[280px] mx-auto'>
                There was a problem communicating with the server. Please try refreshing.
              </p>
            </div>
          ) : filteredDiscussions.length === 0 ? (
            <div className='text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm max-w-xl mx-auto p-12 flex flex-col items-center justify-center'>
              <CalendarIcon className='h-12 w-12 text-slate-300 stroke-[1.5] mb-4' />
              <h3 className='font-extrabold text-slate-800 text-lg'>No discussions found</h3>
              <p className='text-xs text-slate-400 mt-2 max-w-[300px] leading-relaxed'>
                We couldn&apos;t find any {selectedCategory !== 'All' ? `"${selectedCategory}"` : ''} discussions matching your search. Why not create one?
              </p>
              <Button
                onClick={handleCreateClick}
                className='bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl px-5 mt-6 font-bold flex items-center gap-2 h-10'
              >
                <Plus className='h-4 w-4' /> Create Discussion
              </Button>
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300'>
              {filteredDiscussions.map((disc) => (
                <DiscussionCard key={disc.id} discussion={disc} />
              ))}
            </div>
          )}
        </>
      )}

      {/* ==========================================
          VIEW MODE 2: MONTHLY CALENDAR GRID
          ========================================== */}
      {viewMode === 'calendar' && (
        <div className='bg-white rounded-3xl border border-slate-100 shadow-lg p-6 overflow-hidden animate-in fade-in duration-300'>
          {/* Calendar Header Controls */}
          <div className='flex items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-5'>
            <div className='flex items-center gap-1.5'>
              <CalendarIcon className='h-5 w-5 text-indigo-600' />
              <h2 className='font-extrabold text-slate-800 text-lg md:text-xl capitalize'>
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
            </div>

            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => navigateMonth('prev')}
                className='rounded-xl border-slate-200 h-9 w-9 p-0 flex items-center justify-center hover:bg-slate-50'
              >
                <ChevronLeft className='h-4 w-4 text-slate-600' />
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={() => setCurrentMonth(new Date())}
                className='rounded-xl border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 px-3.5 h-9'
              >
                Today
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={() => navigateMonth('next')}
                className='rounded-xl border-slate-200 h-9 w-9 p-0 flex items-center justify-center hover:bg-slate-50'
              >
                <ChevronRight className='h-4 w-4 text-slate-600' />
              </Button>
            </div>
          </div>

          {/* Calendar Grid Container */}
          <div className='grid grid-cols-7 border border-slate-200/80 rounded-2xl overflow-hidden shadow-inner'>
            {/* Weekdays header row */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayName) => (
              <div
                key={dayName}
                className='bg-slate-50 py-3 text-center text-xs font-extrabold uppercase tracking-wider text-slate-400 border-b border-r border-slate-200/80 last:border-r-0'
              >
                {dayName}
              </div>
            ))}

            {/* Days grid cells */}
            {calendarCells.map((day, idx) => {
              const dayEvents = day ? getDayEvents(day) : []
              const isCurrToday = day ? isToday(day) : false

              return (
                <div
                  key={idx}
                  className={cn(
                    'min-h-[110px] p-2.5 border-b border-r border-slate-200/80 last:border-r-0 flex flex-col gap-1.5 transition-colors',
                    // Grey background for padded cells
                    !day && 'bg-slate-50/40',
                    day && 'bg-white hover:bg-slate-50/20'
                  )}
                  style={{
                    gridColumn: idx % 7 === 0 ? '1' : 'auto',
                    borderBottomWidth: idx >= calendarCells.length - 7 ? '0' : '1px',
                  }}
                >
                  {day && (
                    <>
                      {/* Day Number Label */}
                      <span
                        className={cn(
                          'text-xs font-extrabold flex items-center justify-center h-6 w-6 rounded-full self-start shadow-sm',
                          isCurrToday
                            ? 'bg-indigo-600 text-white font-black scale-105 shadow-md shadow-indigo-600/10'
                            : 'text-slate-500 bg-slate-50 border border-slate-100'
                        )}
                      >
                        {format(day, 'd')}
                      </span>

                      {/* Day's Events List */}
                      <div className='flex-1 overflow-y-auto space-y-1 scrollbar-none max-h-[70px]'>
                        {dayEvents.slice(0, 3).map((event) => (
                          <Link
                            key={event.id}
                            href={`/discussions/${event.id}`}
                            className={cn(
                              'block text-[9.5px] font-black truncate px-2 py-0.5 rounded-md hover:opacity-90 leading-tight transition-opacity border border-white/10 shadow-sm text-center uppercase tracking-wide',
                              getCategoryColor(event.category)
                            )}
                            title={event.title}
                          >
                            {event.title}
                          </Link>
                        ))}
                        {dayEvents.length > 3 && (
                          <Link
                            href='/discussions'
                            className='block text-[8.5px] font-bold text-center text-slate-400 bg-slate-50 border border-slate-150 py-0.5 rounded-md hover:bg-slate-100'
                          >
                            + {dayEvents.length - 3} more
                          </Link>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 📅 Create Discussion Modal Trigger */}
      <CreateDiscussionModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </div>
  )
}
