'use client'

import { Home, Settings, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'

export function DashboardNav({ showUsersLink }: { showUsersLink: boolean }) {
  const t = useTranslations('dashboard')
  const pathname = usePathname()

  const isHomeActive = pathname === '/dashboard'
  const isUsersActive =
    pathname === '/dashboard/users' || pathname.startsWith('/dashboard/users/')

  return (
    <nav className='flex flex-1 flex-col gap-1 p-3'>
      <p className='text-muted-foreground px-3 py-2 text-xs font-medium tracking-widest uppercase'>
        {t('menu')}
      </p>
      <Link
        aria-current={isHomeActive ? 'page' : undefined}
        className={cn(
          'flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
          isHomeActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
        )}
        href='/dashboard'
      >
        <Home aria-hidden='true' className='size-4' />
        {t('home')}
      </Link>
      {showUsersLink ? (
        <Link
          aria-current={isUsersActive ? 'page' : undefined}
          className={cn(
            'flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
            isUsersActive
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
          )}
          href='/dashboard/users'
        >
          <Users aria-hidden='true' className='size-4' />
          {t('users')}
        </Link>
      ) : null}
      <span className='text-muted-foreground flex h-9 items-center gap-3 rounded-lg px-3 text-sm opacity-60'>
        <Settings aria-hidden='true' className='size-4' />
        {t('settings')}
      </span>
    </nav>
  )
}
