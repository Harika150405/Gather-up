import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { PrismaClient, VoteType } from '@prisma/client'
import { z } from 'zod'
import { nanoid } from 'nanoid'

dotenv.config()

const prisma = new PrismaClient()
const app = express()
const PORT = process.env.PORT || 5000
const API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

app.use(cors())
app.use(express.json())

const authorize = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization
  if (!authHeader || authHeader !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized backend request' })
  }
  next()
}

app.use(authorize)

const getUserId = (req: express.Request): string | null => {
  const userId = req.headers['x-user-id']
  return typeof userId === 'string' ? userId : null
}

app.post('/api/users/sync', async (req, res) => {
  try {
    const { email, name, image } = req.body
    if (!email) {
      return res.status(400).json({ error: 'Email is required' })
    }

    let user = await prisma.user.findFirst({
      where: { email },
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name,
          image,
          username: nanoid(10),
        },
      })
    } else if (!user.username) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { username: nanoid(10) },
      })
    }

    return res.json(user)
  } catch (error: any) {
    console.error('Error syncing user:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

app.patch('/api/users/username', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const { name } = z.object({ name: z.string().min(3).max(32) }).parse(req.body)

    const exists = await prisma.user.findFirst({
      where: { username: name },
    })

    if (exists) {
      return res.status(409).json({ error: 'Username is taken' })
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { username: name },
    })

    return res.json(updatedUser)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

app.get('/api/users/subscriptions', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId,
      },
      include: {
        subreddit: true,
      },
    })
    return res.json(subscriptions)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/subreddits', async (req, res) => {
  try {
    const subreddits = await prisma.subreddit.findMany()
    return res.json(subreddits)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/subreddits/search', async (req, res) => {
  try {
    const q = req.query.q as string
    if (!q) return res.json([])

    const results = await prisma.subreddit.findMany({
      where: {
        name: {
          startsWith: q,
        },
      },
      take: 5,
    })
    return res.json(results)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/subreddits/by-name', async (req, res) => {
  try {
    const name = req.query.name as string
    const userId = getUserId(req)

    if (!name) return res.status(400).json({ error: 'Subreddit name is required' })

    const subreddit = await prisma.subreddit.findFirst({
      where: { name },
      include: {
        posts: {
          include: {
            author: true,
            votes: true,
            _count: {
              select: { comments: true },
            },
            subreddit: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 4,
        },
      },
    })

    if (!subreddit) return res.status(404).json({ error: 'Subreddit not found' })

    let isSubscribed = false
    if (userId) {
      const subscription = await prisma.subscription.findFirst({
        where: {
          subredditId: subreddit.id,
          userId,
        },
      })
      isSubscribed = !!subscription
    }

    const memberCount = await prisma.subscription.count({
      where: {
        subredditId: subreddit.id,
      },
    })

    return res.json({
      subreddit,
      isSubscribed,
      memberCount,
    })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/subreddits', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const { name } = z.object({ name: z.string().min(3).max(21) }).parse(req.body)

    const subredditExists = await prisma.subreddit.findFirst({
      where: { name },
    })

    if (subredditExists) {
      return res.status(409).json({ error: 'Subreddit already exists' })
    }

    const subreddit = await prisma.subreddit.create({
      data: {
        name,
        creatorId: userId,
      },
    })

    await prisma.subscription.create({
      data: {
        userId,
        subredditId: subreddit.id,
      },
    })

    return res.json(subreddit)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/subreddits/subscribe', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const { subredditId } = z.object({ subredditId: z.string() }).parse(req.body)

    const subscriptionExists = await prisma.subscription.findFirst({
      where: { subredditId, userId },
    })

    if (subscriptionExists) {
      return res.status(400).json({ error: 'Already subscribed' })
    }

    await prisma.subscription.create({
      data: { subredditId, userId },
    })

    return res.json({ subredditId })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/subreddits/unsubscribe', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const { subredditId } = z.object({ subredditId: z.string() }).parse(req.body)

    const subscriptionExists = await prisma.subscription.findFirst({
      where: { subredditId, userId },
    })

    if (!subscriptionExists) {
      return res.status(400).json({ error: 'Not subscribed to unsubscribe' })
    }

    await prisma.subscription.delete({
      where: {
        userId_subredditId: {
          userId,
          subredditId,
        },
      },
    })

    return res.json({ subredditId })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/posts', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 4
    const page = parseInt(req.query.page as string) || 1
    const subredditName = req.query.subredditName as string | undefined
    const type = req.query.type as string | undefined
    const userId = getUserId(req)

    let followedCommunitiesIds: string[] = []

    if (userId) {
      const followed = await prisma.subscription.findMany({
        where: { userId },
        select: { subredditId: true },
      })
      followedCommunitiesIds = followed.map((f) => f.subredditId)
    }

    let whereClause: any = {}

    if (subredditName) {
      whereClause = {
        subreddit: { name: subredditName },
      }
    } else if (type === 'following' && userId) {
      whereClause = {
        subreddit: {
          id: { in: followedCommunitiesIds },
        },
      }
    } else if (type === 'global') {
      whereClause = {
        subredditId: null,
      }
    }

    const posts = await prisma.post.findMany({
      take: limit,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
      include: {
        subreddit: true,
        votes: true,
        author: true,
        _count: {
          select: { comments: true },
        },
      },
      where: whereClause,
    })

    return res.json(posts)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/posts/:id', async (req, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: {
        votes: true,
        author: true,
      },
    })

    if (!post) return res.status(404).json({ error: 'Post not found' })
    return res.json(post)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/posts', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const { title, content, subredditId } = z.object({
      title: z.string().min(3).max(128),
      content: z.any().optional(),
      subredditId: z.string().nullish(),
    }).parse(req.body)

    if (subredditId) {
      const isSubscribed = await prisma.subscription.findFirst({
        where: { subredditId, userId },
      })
      if (!isSubscribed) {
        return res.status(403).json({ error: 'Subscribe to post in this community' })
      }
    }

    const post = await prisma.post.create({
      data: {
        title,
        content: content || null,
        authorId: userId,
        subredditId: subredditId || null,
      },
    })

    return res.json(post)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/posts/:id/vote', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const postId = req.params.id
    const { voteType } = z.object({ voteType: z.enum(['UP', 'DOWN']) }).parse(req.body)

    const existingVote = await prisma.vote.findFirst({
      where: { userId, postId },
    })

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { author: true },
    })

    if (!post) {
      return res.status(404).json({ error: 'Post not found' })
    }

    if (existingVote) {
      if (existingVote.type === voteType) {
        await prisma.vote.delete({
          where: {
            userId_postId: { userId, postId },
          },
        })
        return res.json({ message: 'Vote removed' })
      } else {
        await prisma.vote.update({
          where: {
            userId_postId: { userId, postId },
          },
          data: { type: voteType },
        })
        return res.json({ message: 'Vote updated' })
      }
    }

    await prisma.vote.create({
      data: { type: voteType, userId, postId },
    })

    return res.json({ message: 'Vote registered' })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message })
  }
})

app.get('/api/posts/:id/comments', async (req, res) => {
  try {
    const comments = await prisma.comment.findMany({
      where: {
        postId: req.params.id,
        replyToId: null,
      },
      include: {
        author: true,
        votes: true,
        replies: {
          include: {
            author: true,
            votes: true,
          },
        },
      },
    })
    return res.json(comments)
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/posts/:id/comments', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const postId = req.params.id
    const { text, replyToId } = z.object({
      text: z.string().min(1),
      replyToId: z.string().optional().nullable(),
    }).parse(req.body)

    const comment = await prisma.comment.create({
      data: {
        text,
        postId,
        authorId: userId,
        replyToId: replyToId || null,
      },
    })

    return res.json(comment)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message })
  }
})

app.post('/api/comments/:id/vote', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const commentId = req.params.id
    const { voteType } = z.object({ voteType: z.enum(['UP', 'DOWN']) }).parse(req.body)

    const existingVote = await prisma.commentVote.findFirst({
      where: { userId, commentId },
    })

    if (existingVote) {
      if (existingVote.type === voteType) {
        await prisma.commentVote.delete({
          where: {
            userId_commentId: { userId, commentId },
          },
        })
        return res.json({ message: 'Vote removed' })
      } else {
        await prisma.commentVote.update({
          where: {
            userId_commentId: { userId, commentId },
          },
          data: { type: voteType },
        })
        return res.json({ message: 'Vote updated' })
      }
    }

    await prisma.commentVote.create({
      data: { type: voteType, userId, commentId },
    })

    return res.json({ message: 'Vote registered' })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    return res.status(500).json({ error: error.message })
  }
})

// ==========================================
// SCHEDULED DISCUSSIONS & NOTIFICATIONS API
// ==========================================

// 1. Get Scheduled Discussions
app.get('/api/discussions', async (req, res) => {
  const category = req.query.category as string
  const status = req.query.status as string
  const userId = getUserId(req)
  const now = new Date()

  try {
    let whereClause: any = {}
    if (category && category !== 'All') {
      whereClause.category = category
    }

    if (status === 'upcoming') {
      whereClause.startTime = { gt: now }
    } else if (status === 'ongoing') {
      whereClause.startTime = { lte: now }
      whereClause.endTime = { gte: now }
    } else if (status === 'past') {
      whereClause.endTime = { lt: now }
    }

    let orderByClause: any = { startTime: 'asc' }
    if (status === 'past') {
      orderByClause = { endTime: 'desc' }
    }

    const discussions = await prisma.scheduledDiscussion.findMany({
      where: whereClause,
      include: {
        creator: true,
        attendees: {
          include: {
            user: true,
          },
        },
        _count: {
          select: { attendees: true },
        },
      },
      orderBy: orderByClause,
    })

    const results = discussions.map((disc) => {
      const isRSVPd = userId ? disc.attendees.some((att) => att.userId === userId) : false
      return {
        ...disc,
        isRSVPd,
        attendeeCount: disc._count.attendees,
      }
    })

    return res.json(results)
  } catch (error: any) {
    console.error('Error fetching discussions:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 2. Get Discussion Details
app.get('/api/discussions/:id', async (req, res) => {
  const userId = getUserId(req)

  try {
    let discussion = await prisma.scheduledDiscussion.findUnique({
      where: { id: req.params.id },
      include: {
        creator: true,
        attendees: {
          include: {
            user: true,
          },
        },
        post: {
          include: {
            author: true,
            votes: true,
          },
        },
        _count: {
          select: { attendees: true },
        },
      },
    })

    if (!discussion) {
      return res.status(404).json({ error: 'Discussion not found' })
    }

    // Lazy check: if startTime is reached, but roomCreated is false and postId is null,
    // let's create the post live on-demand to safeguard against any server downtime/skipped cron.
    const now = new Date()
    if (discussion.startTime <= now && !discussion.roomCreated && !discussion.postId) {
      try {
        const newPost = await prisma.post.create({
          data: {
            title: `[Live Discussion] ${discussion.title}`,
            content: {
              type: 'doc',
              content: [
                {
                  type: 'paragraph',
                  attrs: {},
                  content: [
                    {
                      type: 'text',
                      text: `Welcome to the live discussion room for "${discussion.title}".\n\nDescription: ${discussion.description}`,
                    },
                  ],
                },
              ],
            },
            authorId: discussion.creatorId,
            subredditId: null, // Global
          },
        })

        discussion = await prisma.scheduledDiscussion.update({
          where: { id: discussion.id },
          data: {
            postId: newPost.id,
            roomCreated: true,
          },
          include: {
            creator: true,
            attendees: {
              include: {
                user: true,
              },
            },
            post: {
              include: {
                author: true,
                votes: true,
              },
            },
            _count: {
              select: { attendees: true },
            },
          },
        })
      } catch (err) {
        console.error('Failed to create lazy post for discussion room:', err)
      }
    }

    const isRSVPd = userId ? discussion.attendees.some((att) => att.userId === userId) : false

    return res.json({
      ...discussion,
      isRSVPd,
      attendeeCount: discussion._count.attendees,
    })
  } catch (error: any) {
    console.error('Error fetching discussion detail:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 3. Create Discussion
app.post('/api/discussions', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  const createSchema = z.object({
    title: z.string().min(3).max(100),
    description: z.string().min(10),
    category: z.string(),
    startTime: z.string().transform((val) => new Date(val)),
    endTime: z.string().transform((val) => new Date(val)),
    bannerImage: z.string().optional().nullable(),
  })

  try {
    const { title, description, category, startTime, endTime, bannerImage } = createSchema.parse(req.body)
    
    if (startTime >= endTime) {
      return res.status(400).json({ error: 'Start time must be before end time.' })
    }

    const discussion = await prisma.scheduledDiscussion.create({
      data: {
        title,
        description,
        category,
        startTime,
        endTime,
        bannerImage: bannerImage || null,
        creatorId: userId,
      },
    })

    return res.json(discussion)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    console.error('Error creating discussion:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 4. Update Discussion
app.patch('/api/discussions/:id', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  const updateSchema = z.object({
    title: z.string().min(3).max(100).optional(),
    description: z.string().min(10).optional(),
    category: z.string().optional(),
    startTime: z.string().transform((val) => new Date(val)).optional(),
    endTime: z.string().transform((val) => new Date(val)).optional(),
    bannerImage: z.string().optional().nullable(),
  })

  try {
    const discussion = await prisma.scheduledDiscussion.findUnique({
      where: { id: req.params.id },
    })

    if (!discussion) return res.status(404).json({ error: 'Discussion not found' })

    if (discussion.creatorId !== userId) {
      return res.status(403).json({ error: 'Only the event creator can edit this discussion.' })
    }

    const body = updateSchema.parse(req.body)
    
    if (body.startTime && body.endTime && body.startTime >= body.endTime) {
      return res.status(400).json({ error: 'Start time must be before end time.' })
    }

    const updated = await prisma.scheduledDiscussion.update({
      where: { id: req.params.id },
      data: body,
    })

    return res.json(updated)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message })
    }
    console.error('Error updating discussion:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 5. Delete Discussion
app.delete('/api/discussions/:id', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const discussion = await prisma.scheduledDiscussion.findUnique({
      where: { id: req.params.id },
    })

    if (!discussion) return res.status(404).json({ error: 'Discussion not found' })

    if (discussion.creatorId !== userId) {
      return res.status(403).json({ error: 'Only the event creator can delete this discussion.' })
    }

    await prisma.scheduledDiscussion.delete({
      where: { id: req.params.id },
    })

    return res.json({ message: 'Discussion deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting discussion:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 6. RSVP Discussion (Toggle Join/Leave)
app.post('/api/discussions/:id/rsvp', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const discussion = await prisma.scheduledDiscussion.findUnique({
      where: { id: req.params.id },
    })

    if (!discussion) return res.status(404).json({ error: 'Discussion not found' })

    const existingRsvp = await prisma.discussionAttendee.findUnique({
      where: {
        discussionId_userId: {
          discussionId: req.params.id,
          userId,
        },
      },
    })

    if (existingRsvp) {
      await prisma.discussionAttendee.delete({
        where: {
          discussionId_userId: {
            discussionId: req.params.id,
            userId,
          },
        },
      })
      return res.json({ joined: false })
    } else {
      await prisma.discussionAttendee.create({
        data: {
          discussionId: req.params.id,
          userId,
        },
      })
      return res.json({ joined: true })
    }
  } catch (error: any) {
    console.error('Error RSVPing to discussion:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 7. Get Notifications
app.get('/api/notifications', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    return res.json(notifications)
  } catch (error: any) {
    console.error('Error fetching notifications:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 8. Mark Notification as Read
app.post('/api/notifications/:id/read', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
    })

    if (!notification || notification.userId !== userId) {
      return res.status(404).json({ error: 'Notification not found' })
    }

    const updated = await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true },
    })

    return res.json(updated)
  } catch (error: any) {
    console.error('Error reading notification:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// 9. Mark All Notifications as Read
app.post('/api/notifications/read-all', async (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: 'Unauthorized' })

  try {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    })
    return res.json({ message: 'All notifications marked as read' })
  } catch (error: any) {
    console.error('Error reading all notifications:', error)
    return res.status(500).json({ error: error.message || 'Internal Server Error' })
  }
})

// ==========================================
// BACKGROUND WORKER / SCHEDULER
// ==========================================

const startBackgroundScheduler = () => {
  console.log('Background worker scheduler initialized.')
  setInterval(async () => {
    try {
      const now = new Date()
      const fourteenMinsFromNow = new Date(now.getTime() + 14 * 60 * 1000)
      const sixteenMinsFromNow = new Date(now.getTime() + 16 * 60 * 1000)

      // A. Send 15-minute reminders
      const upcomingDiscussions = await prisma.scheduledDiscussion.findMany({
        where: {
          startTime: {
            gte: fourteenMinsFromNow,
            lte: sixteenMinsFromNow,
          },
          reminderSent: false,
        },
        include: {
          attendees: true,
        },
      })

      for (const disc of upcomingDiscussions) {
        const notifications = disc.attendees.map((att) => {
          return prisma.notification.create({
            data: {
              userId: att.userId,
              title: 'Discussion starting soon! ⏰',
              message: `Reminder: "${disc.title}" starts in 15 minutes!`,
              type: 'REMINDER',
              link: `/discussions/${disc.id}`,
            },
          })
        })

        await Promise.all(notifications)
        await prisma.scheduledDiscussion.update({
          where: { id: disc.id },
          data: { reminderSent: true },
        })
        console.log(`[Scheduler] Sent 15-minute reminders for discussion ID: ${disc.id}`)
      }

      // B. Auto-create discussion rooms (Posts) when time starts
      const startingDiscussions = await prisma.scheduledDiscussion.findMany({
        where: {
          startTime: { lte: now },
          roomCreated: false,
        },
        include: {
          attendees: true,
        },
      })

      for (const disc of startingDiscussions) {
        // Create global Post
        const newPost = await prisma.post.create({
          data: {
            title: `[Live Discussion] ${disc.title}`,
            content: {
              type: 'doc',
              content: [
                {
                  type: 'paragraph',
                  attrs: {},
                  content: [
                    {
                      type: 'text',
                      text: `Welcome to the live discussion room for "${disc.title}".\n\nDescription: ${disc.description}`,
                    },
                  ],
                },
              ],
            },
            authorId: disc.creatorId,
            subredditId: null, // Global post
          },
        })

        // Notify attendees
        const notifications = disc.attendees.map((att) => {
          return prisma.notification.create({
            data: {
              userId: att.userId,
              title: 'Discussion room open! 🚀',
              message: `Live Now: "${disc.title}" has started! Join the live discussion room.`,
              type: 'START',
              link: `/discussions/${disc.id}`,
            },
          })
        })

        await Promise.all(notifications)

        // Update discussion with post ID and status
        await prisma.scheduledDiscussion.update({
          where: { id: disc.id },
          data: {
            postId: newPost.id,
            roomCreated: true,
          },
        })
        console.log(`[Scheduler] Created live discussion room (Post ID: ${newPost.id}) for discussion ID: ${disc.id}`)
      }
    } catch (error) {
      console.error('[Scheduler] Error in background worker loop:', error)
    }
  }, 30000) // run every 30 seconds
}

startBackgroundScheduler()

app.listen(PORT, () => {
  // DB connected and server listening
  console.log(`GatherUp backend API server listening on port ${PORT}`)
})

