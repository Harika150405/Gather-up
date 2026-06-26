import { authOptions } from '@/lib/auth'
import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { Icons } from './Icons'
import { buttonVariants } from './ui/Button'
import { UserAccountNav } from './UserAccountNav'
import SearchBar from './SearchBar'
import NotificationsDropdown from './notifications/NotificationsDropdown'

const Navbar = async () => {
  const session = await getServerSession(authOptions)
  return (
    <div className='fixed top-0 inset-x-0 h-fit bg-white/70 backdrop-blur-md border-b border-zinc-200 z-[10] py-2.5 shadow-sm transition-all'>
      <div className='container max-w-7xl h-full mx-auto flex items-center justify-between gap-2'>
        {/* logo */}
        <div className='flex gap-6 items-center'>
          <Link href='/' className='flex gap-2 items-center hover:opacity-90 transition-opacity'>
            <Icons.logo className='h-8 w-8 text-indigo-600 sm:h-6 sm:w-6' />
            <p className='hidden text-zinc-900 text-sm font-bold md:block tracking-tight'>GatherUp</p>
          </Link>
          
          <Link href='/discussions' className='text-sm font-semibold text-zinc-600 hover:text-indigo-600 transition-colors flex items-center gap-1 shrink-0'>
            <span className='hidden sm:inline'>📅 Discussions</span>
            <span className='sm:hidden text-lg'>📅</span>
          </Link>
        </div>

        {/* search bar */}
        <SearchBar />

        {/* actions */}
        <div className='flex items-center gap-2'>
          {session?.user ? (
            <>
              <NotificationsDropdown />
              <UserAccountNav user={session.user} />
            </>
          ) : (
            <Link href='/sign-in' className={buttonVariants()}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}


export default Navbar
