'use client'

import { LayoutDashboard, LogOut } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { isAdmin, signOut, useSession } from '@/shared/auth'
import type { SocialProviderName } from '@/shared/auth/providers'
import { useRouter } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { AuthDialog, type AuthDialogView } from '@/widgets/auth-shell'

const galleryFrost =
  'bg-gray-100/60 backdrop-blur-md dark:bg-[rgba(36,36,36,0.6)]/60'

function initials(name: string, email: string) {
  const source = name.trim() || email.trim()
  if (!source) return 'U'
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

function GalleryAccountMenu({
  user,
  className,
}: {
  user: {
    name: string
    email: string
    image?: string | null
    role?: string | null
  }
  className?: string
}) {
  const t = useTranslations('auth')
  const tMenu = useTranslations('commandMenu')
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const admin = isAdmin(user.role)

  const leave = async () => {
    if (signingOut) return
    setSigningOut(true)
    const { error } = await signOut()
    setSigningOut(false)
    if (error) return
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={user.name}
        className={cn(
          'group inline-flex size-12 cursor-pointer items-center justify-center rounded-full',
          className,
        )}
      >
        <Avatar
          className={cn(
            'size-12 transition-transform duration-300 group-hover:scale-105 group-data-popup-open:scale-100',
            !user.image && 'after:hidden',
          )}
        >
          {user.image ? <AvatarImage alt='' src={user.image} /> : null}
          <AvatarFallback
            className={cn(galleryFrost, 'text-foreground text-sm font-medium')}
          >
            {initials(user.name, user.email)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='min-w-40 origin-(--transform-origin) scale-100 opacity-100 transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0'
        sideOffset={8}
        style={{ animation: 'none' }}
      >
        {admin ? (
          <DropdownMenuItem onClick={() => router.push('/dashboard')}>
            <LayoutDashboard />
            {tMenu('dashboard')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem disabled={signingOut} onClick={leave}>
          <LogOut />
          {t('sign-out')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function GalleryAccountButton({
  providers,
  className,
}: {
  providers: SocialProviderName[]
  className?: string
}) {
  const t = useTranslations('auth')
  const { data, isPending } = useSession()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<AuthDialogView>('sign-in')
  const user = data?.user

  if (isPending) {
    return <span aria-hidden='true' className='size-12' />
  }

  if (user) {
    return <GalleryAccountMenu className={className} user={user} />
  }

  return (
    <>
      <button
        className={cn(
          'inline-flex h-12 cursor-pointer items-center rounded-full px-5 text-sm font-medium transition-transform duration-300 hover:scale-105',
          galleryFrost,
          className,
        )}
        onClick={() => {
          setView('sign-in')
          setOpen(true)
        }}
        type='button'
      >
        {t('sign-in')}
      </button>
      <AuthDialog
        onOpenChange={setOpen}
        onViewChange={setView}
        open={open}
        providers={providers}
        view={view}
      />
    </>
  )
}
