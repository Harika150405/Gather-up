# GatherUp – Modern Community Discussion Platform

A full-stack community platform inspired by Reddit, built with **Next.js**, **TypeScript**, **Tailwind CSS**, **Prisma**, **MySQL**, and **NextAuth**. Users can create communities, share posts, join real-time discussions, and participate in scheduled community sessions.

---

## ✨ Features

- 🔐 Google Authentication (NextAuth)
- 👥 Create & join communities
- 📝 Create text, image, and link posts
- 👍 Upvote & downvote posts and comments
- 💬 Nested comments and replies
- 📅 Scheduled discussion sessions
- ⚡ Real-time chat with Socket.IO
- 🤖 AI-powered content moderation
- 🔍 Search communities and posts
- 📷 Image uploads & link previews
- 🚀 Infinite scrolling & optimistic updates
- 📱 Fully responsive design

---

## 🛠️ Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Prisma ORM
- MySQL
- NextAuth
- Socket.IO
- React Query

---

## ⚙️ Installation

```bash
git clone https://github.com/Harika150405/Gatherup.git

cd Gatherup

npm install

npx prisma generate

npx prisma migrate dev

npm run dev
```

Create a `.env` file with:

```env
DATABASE_URL=

NEXTAUTH_SECRET=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

UPLOADTHING_SECRET=
UPLOADTHING_APP_ID=

REDIS_URL=
REDIS_SECRET=
```

---
