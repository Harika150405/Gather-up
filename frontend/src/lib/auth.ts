import { NextAuthOptions, getServerSession } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/sign-in',
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || 'dummy',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'dummy',
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "text", placeholder: "test@example.com" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email) return null

        try {
          const res = await fetch(`${process.env.BACKEND_API_URL || 'http://127.0.0.1:5000'}/api/users/sync`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'}`
            },
            body: JSON.stringify({
              email: credentials.email,
              name: credentials.email.split('@')[0],
              image: null
            })
          })

          if (!res.ok) return null
          const user = await res.json()
          return user
        } catch (error) {
          console.error('Credentials authorization error:', error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async session({ token, session }) {
      if (token) {
        session.user.id = token.id
        session.user.name = token.name
        session.user.email = token.email
        session.user.image = token.picture
        session.user.username = token.username
      }

      return session
    },

    async jwt({ token, user }) {
      if (!token.email) return token

      try {
        const res = await fetch(`${process.env.BACKEND_API_URL || 'http://127.0.0.1:5000'}/api/users/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'}`
          },
          body: JSON.stringify({
            email: token.email,
            name: token.name,
            image: token.picture
          })
        })

        if (res.ok) {
          const dbUser = await res.json()
          return {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            picture: dbUser.image,
            username: dbUser.username,
          }
        }
      } catch (error) {
        console.error('Error syncing user in JWT callback:', error)
      }

      if (user) {
        token.id = user.id
      }
      return token
    },
    redirect() {
      return '/'
    },
  },
}

export const getAuthSession = () => getServerSession(authOptions)

