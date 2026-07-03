'use client'

import { formatTimeToNow } from '@/lib/utils'
import { Post, User, Vote } from '@prisma/client'
import { MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { FC, useRef } from 'react'
import EditorOutput from './EditorOutput'
import PostVoteClient from './post-vote/PostVoteClient'

type PartialVote = Pick<Vote, 'type'>

interface PostProps {
  post: Post & {
    author: User
    votes: Vote[]
  }
  votesAmt: number
  subredditName: string
  currentVote?: PartialVote
  commentAmt: number
}

const Post: FC<PostProps> = ({
  post,
  votesAmt: _votesAmt,
  currentVote: _currentVote,
  subredditName,
  commentAmt,
}) => {
  const pRef = useRef<HTMLParagraphElement>(null)

  return (
    <div className='rounded-xl bg-white border border-zinc-100 shadow-sm hover:shadow-md transition duration-200 overflow-hidden'>
      <div className='px-6 py-5 flex justify-between gap-4'>
        <PostVoteClient
          postId={post.id}
          initialVotesAmt={_votesAmt}
          initialVote={_currentVote?.type}
        />

        <div className='w-0 flex-1'>
          <div className='max-h-40 mt-1 text-xs text-zinc-400 font-medium'>
            {subredditName ? (
              <>
                <a
                  className='font-bold text-zinc-900 text-sm hover:text-indigo-600 transition-colors'
                  href={subredditName === 'global' ? '/' : `/r/${subredditName}`}>
                  {subredditName === 'global' ? '🌍 Global' : `r/${subredditName}`}
                </a>
                <span className='px-1'>•</span>
              </>
            ) : null}
            <span>Posted by u/{post.author.username}</span>{' '}
            {formatTimeToNow(new Date(post.createdAt))}
          </div>
          <a href={`/r/${subredditName}/post/${post.id}`}>
            <h1 className='text-xl font-bold py-2 leading-6 text-zinc-900 hover:text-indigo-600 transition-colors'>
              {post.title}
            </h1>
          </a>

          <div
            className='relative text-sm max-h-40 w-full overflow-clip text-zinc-600'
            ref={pRef}>
            <EditorOutput content={post.content} />
            {pRef.current?.clientHeight === 160 ? (
              // blur bottom if content is too long
              <div className='absolute bottom-0 left-0 h-24 w-full bg-gradient-to-t from-white to-transparent'></div>
            ) : null}
          </div>
        </div>
      </div>

      <div className='bg-zinc-50/70 border-t border-zinc-100 z-20 text-xs font-semibold tracking-wider text-zinc-500 px-6 py-3.5 sm:px-6'>
        <Link
          href={`/r/${subredditName}/post/${post.id}`}
          className='w-fit flex items-center gap-2 hover:text-indigo-600 transition-colors'>
          <MessageSquare className='h-4 w-4 text-zinc-400' /> {commentAmt} comments
        </Link>
      </div>
    </div>
  )
}
export default Post
