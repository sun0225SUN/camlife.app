'use client'

import { ChevronsUpDown, LogOut } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { signOut, type UserRole } from '@/shared/auth'
import { useRouter } from '@/shared/i18n/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui/sidebar'
import { NavLabel } from './nav-label'

export interface DashboardUser {
  id: string
  name: string
  email: string
  image?: string | null
  role: UserRole
}

function getUserInitials(name: string, email: string) {
  const source = name.trim() || email.trim()
  if (!source) return 'U'

  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }

  return source.slice(0, 2).toUpperCase()
}

export function NavUser({ user }: { user: DashboardUser }) {
  const tAuth = useTranslations('auth')
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const initials = getUserInitials(user.name, user.email)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)

    try {
      await signOut()
      router.push('/sign-in')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                className='hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent h-auto gap-2 rounded-xl px-2 py-1.5 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:p-0!'
                size='lg'
              />
            }
          >
            <Avatar className='size-8'>
              {user.image ? (
                <AvatarImage alt={user.name} src={user.image} />
              ) : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <NavLabel className='flex min-w-0 flex-1 items-center gap-2'>
              <span className='grid min-w-0 flex-1 text-left leading-tight'>
                <span className='truncate text-[15px] font-medium'>
                  {user.name}
                </span>
                <span className='text-muted-foreground truncate text-xs'>
                  {user.email}
                </span>
              </span>
              <ChevronsUpDown className='text-muted-foreground size-4 shrink-0' />
            </NavLabel>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align='start'
            className='min-w-56 rounded-lg'
            side='top'
            sideOffset={8}
          >
            <DropdownMenuItem disabled={signingOut} onClick={handleSignOut}>
              <LogOut />
              {tAuth('sign-out')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
