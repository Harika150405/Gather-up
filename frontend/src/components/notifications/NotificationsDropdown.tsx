'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Bell, CheckCheck, Clock, Flame, Calendar } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { toast } from '@/hooks/use-toast'

interface Notification {
  id: string
  title: string
  message: string
  type: 'REMINDER' | 'START' | string
  link: string | null
  read: boolean
  createdAt: string
}

export default function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const queryClient = useQueryClient()

  // 1. Fetch Notifications
  const { data: notifications = [], refetch } = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await axios.get('/api/notifications')
      return data
    },
    refetchInterval: 10000, // poll every 10s
    onError: () => {
      // Fail silently for background polling
    }
  })

  const unreadCount = notifications.filter((n) => !n.read).length

  // 2. Mark Single as Read
  const { mutate: markAsRead } = useMutation({
    mutationFn: async (id: string) => {
      await axios.post(`/api/notifications/${id}/read`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications'])
    },
  })

  // 3. Mark All as Read
  const { mutate: markAllAsRead, isLoading: isMarkingAll } = useMutation({
    mutationFn: async () => {
      await axios.post('/api/notifications/read-all')
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications'])
      toast({
        title: 'All notifications marked as read.',
      })
    },
  })

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id)
    }
    setIsOpen(false)
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className='relative p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600 focus:outline-none'
          aria-label='Notifications'
        >
          <Bell className='h-5 w-5' />
          {unreadCount > 0 && (
            <span className='absolute top-1.5 right-1.5 h-4 w-4 text-[9px] font-bold bg-indigo-600 text-white rounded-full flex items-center justify-center border border-white animate-pulse'>
              {unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className='w-80 bg-white shadow-xl rounded-xl border border-slate-100 p-1 z-50'
        align='end'
      >
        <div className='flex items-center justify-between p-3 border-b border-slate-100'>
          <h2 className='font-bold text-slate-800 text-sm'>Notifications</h2>
          {unreadCount > 0 && (
            <Button
              variant='ghost'
              size='xs'
              onClick={() => markAllAsRead()}
              disabled={isMarkingAll}
              className='text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold text-xs flex items-center gap-1 h-fit py-1 px-2'
            >
              <CheckCheck className='h-3.5 w-3.5' />
              Read all
            </Button>
          )}
        </div>

        <div className='max-h-80 overflow-y-auto py-1'>
          {notifications.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-8 text-center text-slate-400'>
              <Bell className='h-8 w-8 mb-2 stroke-[1.5]' />
              <p className='text-xs font-medium'>No notifications yet</p>
            </div>
          ) : (
            notifications.map((notification) => {
              const Icon = notification.type === 'START' ? Flame : Clock
              const iconColor = notification.type === 'START' ? 'text-amber-500 bg-amber-50' : 'text-indigo-500 bg-indigo-50'

              return (
                <DropdownMenuItem
                  key={notification.id}
                  className={cn(
                    'flex gap-3 p-3 cursor-pointer hover:bg-slate-50 transition-colors outline-none rounded-lg mb-0.5',
                    !notification.read && 'bg-indigo-50/20 font-medium'
                  )}
                  onSelect={() => handleNotificationClick(notification)}
                  asChild
                >
                  <Link href={notification.link || '#'}>
                    <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm', iconColor)}>
                      <Icon className='h-4 w-4' />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-start justify-between gap-1.5'>
                        <p className={cn('text-xs text-slate-800 leading-tight truncate', !notification.read && 'font-bold')}>
                          {notification.title}
                        </p>
                        <span className='text-[10px] text-slate-400 flex items-center gap-0.5 whitespace-nowrap shrink-0'>
                          <Clock className='h-3 w-3' />
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: false })}
                        </span>
                      </div>
                      <p className='text-[11px] text-slate-500 mt-1 leading-normal break-words'>
                        {notification.message}
                      </p>
                    </div>
                  </Link>
                </DropdownMenuItem>
              )
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
