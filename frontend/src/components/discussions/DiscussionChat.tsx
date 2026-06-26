'use client'

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios, { AxiosError } from 'axios'
import { Send, Loader2, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { UserAvatar } from '@/components/UserAvatar'
import CommentVotes from '@/components/CommentVotes'
import { formatDistanceToNow } from 'date-fns'
import { toast } from '@/hooks/use-toast'
import { useCustomToasts } from '@/hooks/use-custom-toasts'
import { cn } from '@/lib/utils'

interface ExtendedComment {
  id: string
  text: string
  createdAt: string
  postId: string
  authorId: string
  replyToId: string | null
  author: {
    id: string
    username: string | null
    image: string | null
  }
  votes: {
    userId: string
    commentId: string
    type: 'UP' | 'DOWN'
  }[]
}

interface DiscussionChatProps {
  postId: string
  currentUserId: string | null
  isPast: boolean
  isOngoing: boolean
}

export default function DiscussionChat({
  postId,
  currentUserId,
  isPast,
  isOngoing,
}: DiscussionChatProps) {
  const queryClient = useQueryClient()
  const { loginToast } = useCustomToasts()
  const [inputText, setInputText] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const isFirstLoad = useRef(true)

  // 1. Query for fetching live chat comments
  const { data: comments = [], isLoading } = useQuery<ExtendedComment[]>({
    queryKey: ['discussion-chat', postId],
    queryFn: async () => {
      const { data } = await axios.get(`/api/posts/${postId}/comments`)
      // Sort comments by creation date ascending so the flow runs top-to-bottom
      return data.sort(
        (a: ExtendedComment, b: ExtendedComment) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
    },
    refetchInterval: isOngoing ? 3000 : false, // Poll every 3s if ongoing
  })

  // Scroll to bottom helper
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Scroll to bottom on initial load or new messages
  useEffect(() => {
    if (comments.length > 0) {
      if (isFirstLoad.current) {
        // Instant scroll on first mount
        chatEndRef.current?.scrollIntoView({ behavior: 'auto' })
        isFirstLoad.current = false
      } else {
        scrollToBottom()
      }
    }
  }, [comments])

  // 2. Mutation to post chat comment
  const { mutate: sendMessage, isLoading: isSending } = useMutation({
    mutationFn: async (text: string) => {
      await axios.patch('/api/subreddit/post/comment', {
        postId,
        text,
      })
    },
    onError: (err) => {
      if (err instanceof AxiosError) {
        if (err.response?.status === 401) {
          return loginToast()
        }
      }
      toast({
        title: 'Could not send message',
        description: 'Please try again.',
        variant: 'destructive',
      })
    },
    onSuccess: () => {
      setInputText('')
      queryClient.invalidateQueries(['discussion-chat', postId])
      // Force scroll to bottom immediately on success
      setTimeout(scrollToBottom, 50)
    },
  })

  const handleSend = () => {
    const trimmed = inputText.trim()
    if (!trimmed || isSending) return
    sendMessage(trimmed)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className='flex flex-col h-[550px] bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-inner'>
      {/* Messages Feed */}
      <div className='flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-zinc-50/50'>
        {isLoading && comments.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-full text-slate-400 gap-2'>
            <Loader2 className='h-8 w-8 animate-spin text-indigo-500' />
            <p className='text-xs font-semibold'>Connecting to discussion room...</p>
          </div>
        ) : comments.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-full text-slate-400 gap-2 p-6 text-center'>
            <span className='text-3xl'>💬</span>
            <p className='text-sm font-bold text-slate-600'>Welcome to the discussion!</p>
            <p className='text-xs text-slate-400 max-w-[260px]'>
              No messages have been posted yet. Type a message below to start chatting!
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const isMe = currentUserId === comment.authorId
            const votesAmt = comment.votes.reduce((acc, vote) => {
              if (vote.type === 'UP') return acc + 1
              if (vote.type === 'DOWN') return acc - 1
              return acc
            }, 0)

            const currentVote = comment.votes.find(
              (vote) => vote.userId === currentUserId
            )

            return (
              <div
                key={comment.id}
                className={cn(
                  'flex gap-2 max-w-[85%] items-end',
                  isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'
                )}
              >
                {/* Avatar */}
                <UserAvatar
                  user={{
                    name: comment.author.username || null,
                    image: comment.author.image || null,
                  }}
                  className='h-7 w-7 shadow-sm'
                />

                <div className='flex flex-col space-y-1 min-w-0'>
                  {/* Author / Time */}
                  <div
                    className={cn(
                      'flex items-center gap-1.5 text-[10px] text-slate-400 px-1 font-semibold',
                      isMe && 'justify-end'
                    )}
                  >
                    <span className='text-slate-600 font-bold'>
                      {isMe ? 'You' : `u/${comment.author.username || 'user'}`}
                    </span>
                    <span>•</span>
                    <span>
                      {formatDistanceToNow(new Date(comment.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={cn(
                      'p-3 rounded-2xl shadow-sm border text-sm break-words leading-relaxed',
                      isMe
                        ? 'bg-indigo-600 border-indigo-500 text-white rounded-br-none'
                        : 'bg-white border-slate-100 text-slate-800 rounded-bl-none'
                    )}
                  >
                    {comment.text}
                  </div>

                  {/* Voting Panel */}
                  <div className={cn('flex items-center mt-1', isMe && 'justify-end')}>
                    <CommentVotes
                      commentId={comment.id}
                      votesAmt={votesAmt}
                      currentVote={currentVote ? { type: currentVote.type } : undefined}
                    />
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input / Control Panel */}
      <div className='p-3.5 bg-white border-t border-slate-200 shrink-0'>
        {isPast ? (
          <div className='bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-center gap-2 text-slate-400 font-semibold text-xs select-none'>
            <MessageSquare className='h-4 w-4 text-slate-400' />
            This discussion has concluded. Chat is read-only.
          </div>
        ) : !currentUserId ? (
          <div className='bg-slate-50 border border-dashed border-slate-200 rounded-xl p-3.5 text-center text-xs text-slate-500 font-medium'>
            Please sign in to send messages in the discussion room.
          </div>
        ) : (
          <div className='flex gap-2.5 items-end'>
            <Textarea
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Type a message (Enter to send)...'
              disabled={isSending}
              className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl max-h-24 min-h-[40px] resize-none flex-1 py-2.5 px-3.5 text-sm'
            />
            <Button
              onClick={handleSend}
              disabled={!inputText.trim() || isSending}
              className='bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl h-10 w-10 p-0 flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/10 transition-all active:scale-95'
            >
              {isSending ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Send className='h-4.5 w-4.5' />
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
