'use client'

import { Check, ChevronsUpDown, Languages, LogOut, Palette } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { useLanguageToggle } from '@/features/language'
import { signOut, type UserRole } from '@/shared/auth'
import { routing } from '@/shared/i18n'
import { useRouter } from '@/shared/i18n/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import { Badge } from '@/shared/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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

const THEME_OPTIONS = ['light', 'dark', 'system'] as const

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
  const { isMobile } = useSidebar()
  const t = useTranslations('dashboard')
  const tAuth = useTranslations('auth')
  const tLanguage = useTranslations('language')
  const tTheme = useTranslations('theme')
  const { theme, setTheme } = useTheme()
  const { locale: currentLocale, onSelectChange } = useLanguageToggle()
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
                className='aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground'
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
            <NavLabel className='flex flex-1 items-center gap-2'>
              <span className='grid max-w-36 min-w-0 flex-1 text-left text-sm leading-tight'>
                <span className='truncate font-medium'>{user.name}</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {user.email}
                </span>
              </span>
              <ChevronsUpDown className='ml-auto' />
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
                  <div className='grid flex-1 text-left text-sm leading-tight'>
                    <div className='flex items-center gap-1.5'>
                      <span className='text-foreground truncate font-medium'>
                        {user.name}
                      </span>
                      <Badge
                        variant={
                          user.role === 'super_admin' ? 'default' : 'secondary'
                        }
                      >
                        {t(`roles.${user.role}`)}
                      </Badge>
                    </div>
                    <span className='text-muted-foreground truncate text-xs'>
                      {user.email}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Palette />
                  <span>{tTheme('theme')}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    {THEME_OPTIONS.map((option) => (
                      <DropdownMenuItem
                        key={option}
                        onClick={() => setTheme(option)}
                      >
                        <span className='flex-1'>{tTheme(option)}</span>
                        {theme === option ? <Check /> : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Languages />
                  <span>{tLanguage('language')}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    {routing.locales.map((locale) => (
                      <DropdownMenuItem
                        key={locale}
                        onClick={() => onSelectChange(locale)}
                      >
                        <span className='flex-1'>{tLanguage(locale)}</span>
                        {currentLocale === locale ? <Check /> : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem
                disabled={signingOut}
                onClick={handleSignOut}
                variant='destructive'
              >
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
