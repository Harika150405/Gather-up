'use client'

import { cn } from '@/lib/utils'
import { signIn } from 'next-auth/react'
import * as React from 'react'
import { FC } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/hooks/use-toast'
import { Icons } from './Icons'

interface UserAuthFormProps extends React.HTMLAttributes<HTMLDivElement> {}

const UserAuthForm: FC<UserAuthFormProps> = ({ className, ...props }) => {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = React.useState<boolean>(false)
  const [email, setEmail] = React.useState<string>('')
  const [password, setPassword] = React.useState<string>('')

  const loginWithGoogle = async () => {
    setIsLoading(true)

    try {
      await signIn('google')
    } catch (error) {
      toast({
        title: 'Error',
        description: 'There was an error logging in with Google',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      return toast({
        title: 'Email required',
        description: 'Please enter your email to sign in.',
        variant: 'destructive',
      })
    }

    setIsLoading(true)
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: true,
        callbackUrl: '/',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'There was an error signing in. Please check your credentials.',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-4', className)} {...props}>
      <form onSubmit={loginWithCredentials} className='flex flex-col gap-3'>
        <div className='flex flex-col gap-1'>
          <label className='text-xs font-semibold text-zinc-600 dark:text-zinc-400'>Email</label>
          <input
            type='email'
            placeholder='test@example.com'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            className='flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300'
          />
        </div>
        <div className='flex flex-col gap-1'>
          <label className='text-xs font-semibold text-zinc-600 dark:text-zinc-400'>Password</label>
          <input
            type='password'
            placeholder='••••••••'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            className='flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300'
          />
        </div>
        <Button
          isLoading={isLoading}
          type='submit'
          className='w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-md h-10 transition-colors'
          disabled={isLoading}>
          Sign In with Email
        </Button>
      </form>

      <div className='relative flex items-center py-2'>
        <div className='flex-grow border-t border-zinc-200 dark:border-zinc-800'></div>
        <span className='flex-shrink mx-4 text-zinc-400 text-xs font-semibold uppercase'>or</span>
        <div className='flex-grow border-t border-zinc-200 dark:border-zinc-800'></div>
      </div>

      <Button
        isLoading={isLoading}
        type='button'
        size='sm'
        className='w-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 hover:text-zinc-950'
        onClick={loginWithGoogle}
        disabled={isLoading}>
        {isLoading ? null : <Icons.google className='h-4 w-4 mr-2' />}
        Continue with Google
      </Button>
    </div>
  )
}

export default UserAuthForm
