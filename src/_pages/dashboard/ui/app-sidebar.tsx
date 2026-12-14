'use client'

import { Images, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentProps } from 'react'
import { isSuperAdmin } from '@/shared/auth'
import { Link, usePathname } from '@/shared/i18n/navigation'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui/sidebar'
import { NavLabel } from './nav-label'
import { NavLogo } from './nav-logo'
import { type DashboardUser, NavUser } from './nav-user'

export function AppSidebar({
  user,
  ...props
}: ComponentProps<typeof Sidebar> & {
  user: DashboardUser
}) {
  const t = useTranslations('dashboard')
  const pathname = usePathname()
  const showUsersLink = isSuperAdmin(user.role)

  const isAssetsActive = pathname === '/dashboard'
  const isUsersActive =
    pathname === '/dashboard/users' || pathname.startsWith('/dashboard/users/')

  return (
    <Sidebar collapsible='icon' variant='inset' {...props}>
      <SidebarHeader>
        <NavLogo />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className='gap-1'>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isAssetsActive}
                render={<Link href='/dashboard' />}
                tooltip={t('assets.title')}
              >
                <Images aria-hidden='true' />
                <NavLabel>{t('assets.title')}</NavLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {showUsersLink ? (
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isUsersActive}
                  render={<Link href='/dashboard/users' />}
                  tooltip={t('users')}
                >
                  <Users />
                  <NavLabel>{t('users')}</NavLabel>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ) : null}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
