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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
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
  const { isMobile } = useSidebar()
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
                className='hover:bg-sidebar-accent data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground h-auto gap-2 rounded-lg px-2 py-1.5 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:p-0!'
                size='lg'
              />
            }
          >
            <Avatar className='size-8 rounded-lg'>
              {user.image ? (
                <AvatarImage alt={user.name} src={user.image} />
              ) : null}
              <AvatarFallback className='rounded-lg'>{initials}</AvatarFallback>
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
            align='end'
            className='min-w-56 rounded-lg'
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className='p-0 font-normal'>
                <div className='flex items-center gap-2 px-1 py-1.5 text-left text-sm'>
                  <Avatar className='size-8 rounded-lg'>
                    {user.image ? (
                      <AvatarImage alt={user.name} src={user.image} />
                    ) : null}
                    <AvatarFallback className='rounded-lg'>
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className='grid min-w-0 flex-1 text-left text-sm leading-tight'>
                    <span className='truncate font-medium'>{user.name}</span>
                    <span className='text-muted-foreground truncate text-xs'>
                      {user.email}
                    </span>
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={signingOut} onClick={handleSignOut}>
                <LogOut />
                {tAuth('sign-out')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
