import { getAuthSession } from '@/lib/auth'
import CreateComment from './CreateComment'
import PostComment from './comments/PostComment'

type ExtendedComment = {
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
  replies: ReplyComment[]
}

type ReplyComment = {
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

interface CommentsSectionProps {
  postId: string
}

const CommentsSection = async ({ postId }: CommentsSectionProps) => {
  const session = await getAuthSession()

  const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
  const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

  let comments: ExtendedComment[] = []
  try {
    const res = await fetch(`${BACKEND_API_URL}/api/posts/${postId}/comments`, {
      headers: { 'Authorization': `Bearer ${BACKEND_API_SECRET}` },
      cache: 'no-store'
    })
    if (res.ok) {
      comments = await res.json()
    }
  } catch (error) {
    console.error('Error fetching comments:', error)
  }

  return (
    <div className='flex flex-col gap-y-4 mt-4'>
      <hr className='w-full h-px my-6' />

      <CreateComment postId={postId} />

      <div className='flex flex-col gap-y-6 mt-4'>
        {comments
          .filter((comment) => !comment.replyToId)
          .map((topLevelComment) => {
            const topLevelCommentVotesAmt = topLevelComment.votes.reduce(
              (acc, vote) => {
                if (vote.type === 'UP') return acc + 1
                if (vote.type === 'DOWN') return acc - 1
                return acc
              },
              0
            )

            const topLevelCommentVote = topLevelComment.votes.find(
              (vote) => vote.userId === session?.user.id
            )

            return (
              <div key={topLevelComment.id} className='flex flex-col'>
                <div className='mb-2'>
                  <PostComment
                    comment={topLevelComment as any}
                    currentVote={topLevelCommentVote as any}
                    votesAmt={topLevelCommentVotesAmt}
                    postId={postId}
                  />
                </div>

                {/* Render replies */}
                {topLevelComment.replies
                  .sort((a, b) => b.votes.length - a.votes.length) // Sort replies by most liked
                  .map((reply) => {
                    const replyVotesAmt = reply.votes.reduce((acc, vote) => {
                      if (vote.type === 'UP') return acc + 1
                      if (vote.type === 'DOWN') return acc - 1
                      return acc
                    }, 0)

                    const replyVote = reply.votes.find(
                      (vote) => vote.userId === session?.user.id
                    )

                    return (
                      <div
                        key={reply.id}
                        className='ml-2 py-2 pl-4 border-l-2 border-zinc-200'>
                        <PostComment
                          comment={reply as any}
                          currentVote={replyVote as any}
                          votesAmt={replyVotesAmt}
                          postId={postId}
                        />
                      </div>
                    )
                  })}
              </div>
            )
          })}
      </div>
    </div>
  )
}

export default CommentsSection
