import { Aperture, User, Users } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { LanguageToggle } from '@/features/language'
import { ThemeToggle } from '@/features/theme'
import { canManageUsers, normalizeUserRole } from '@/shared/auth'
import type { Session } from '@/shared/auth/index.server'
import { Link } from '@/shared/i18n/navigation'
import { DashboardNav } from './dashboard-nav'
import { SignOutButton } from './sign-out-button'

export async function DashboardShell({
  children,
  session,
}: {
  children: ReactNode
  session: Session
}) {
  const t = await getTranslations('dashboard')
  const role = normalizeUserRole(session.user.role)
  const showUsersLink = canManageUsers(role)

  return (
    <div className='bg-muted/30 min-h-svh md:grid md:grid-cols-[16rem_1fr]'>
      <aside className='bg-sidebar text-sidebar-foreground border-sidebar-border hidden border-r md:flex md:flex-col'>
        <Link className='flex h-20 items-center gap-3 border-b px-6' href='/'>
          <span className='bg-sidebar-primary text-sidebar-primary-foreground flex size-9 items-center justify-center rounded-xl'>
            <Aperture aria-hidden='true' />
          </span>
          <span className='font-semibold tracking-tight'>Camlife</span>
        </Link>

        <DashboardNav showUsersLink={showUsersLink} />

        <div className='border-t p-3'>
          <div className='mb-2 flex items-center gap-3 rounded-lg px-3 py-2'>
            <span className='bg-sidebar-accent flex size-9 items-center justify-center rounded-lg'>
              <User aria-hidden='true' />
            </span>
            <div className='min-w-0 flex-1 text-sm'>
              <div className='flex items-center gap-1.5'>
                <p className='truncate font-medium'>{session.user.name}</p>
                <span className='bg-sidebar-accent text-sidebar-accent-foreground shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium'>
                  {t(`roles.${role}`)}
                </span>
              </div>
              <p className='text-muted-foreground truncate text-xs'>
                {session.user.email}
              </p>
            </div>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <div className='min-w-0'>
        <header className='bg-background/85 sticky top-0 z-10 flex h-20 items-center justify-between border-b px-5 backdrop-blur-xl sm:px-8'>
          <div>
            <p className='text-muted-foreground text-sm'>{t('overview')}</p>
            <h1 className='text-xl font-semibold'>{t('dashboard')}</h1>
          </div>
          <div className='flex items-center gap-2'>
            {showUsersLink ? (
              <Link
                className='text-muted-foreground hover:text-foreground inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium md:hidden'
                href='/dashboard/users'
              >
                <Users aria-hidden='true' className='size-3.5' />
                {t('users')}
              </Link>
            ) : null}
            <p className='text-muted-foreground max-w-40 truncate text-xs md:hidden'>
              {session.user.email}
            </p>
            <LanguageToggle />
            <ThemeToggle />
            <div className='md:hidden'>
              <SignOutButton className='w-auto px-2' />
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}
