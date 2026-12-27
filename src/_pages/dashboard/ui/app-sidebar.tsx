'use client'

import { Aperture, Home, Images, Search, Settings2, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentProps } from 'react'
import { commandMenuOpenEvent } from '@/features/command-menu'
import { isSuperAdmin } from '@/shared/auth'
import { Link, usePathname } from '@/shared/i18n/navigation'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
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
  const isSettingsActive =
    pathname === '/dashboard/settings' ||
    pathname.startsWith('/dashboard/settings/')

  function openSearch() {
    window.dispatchEvent(new Event(commandMenuOpenEvent))
  }

  return (
    <Sidebar collapsible='icon' variant='inset' {...props}>
      <SidebarHeader>
        <NavLogo />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className='px-2 pt-2 pb-1'>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className='border-input text-muted-foreground hover:bg-sidebar-accent h-9 gap-2.5 border bg-transparent font-normal'
                onClick={openSearch}
                tooltip={t('search')}
              >
                <Search aria-hidden='true' />
                <NavLabel className='flex min-w-0 flex-1 items-center justify-between gap-2'>
                  <span>{t('search')}</span>
                  <kbd className='border-sidebar-border bg-sidebar-accent/50 text-muted-foreground inline-flex h-5 min-w-9 shrink-0 items-center justify-center rounded-sm border px-1.5 font-sans text-[10px] leading-none font-medium'>
                    ⌘K
                  </kbd>
                </NavLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup className='px-2 py-1'>
          <SidebarMenu className='gap-1'>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isAssetsActive}
                render={<Link href='/dashboard' />}
                tooltip={t('overview')}
              >
                <Home aria-hidden='true' />
                <NavLabel>{t('overview')}</NavLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup className='px-2 py-1'>
          <SidebarGroupLabel>{t('applications')}</SidebarGroupLabel>
          <SidebarMenu className='gap-1'>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={
                  pathname === '/dashboard/library' ||
                  pathname.startsWith('/dashboard/library/')
                }
                render={<Link href='/dashboard/library' />}
                tooltip={t('library')}
              >
                <Images aria-hidden='true' />
                <NavLabel>{t('library')}</NavLabel>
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

        <SidebarGroup className='px-2 py-1'>
          <SidebarGroupLabel>{t('tools')}</SidebarGroupLabel>
          <SidebarMenu className='gap-1'>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <a
                    href='https://studio.camlife.app'
                    rel='noreferrer'
                    target='_blank'
                  />
                }
                tooltip={t('studio')}
              >
                <Aperture aria-hidden='true' />
                <NavLabel>{t('studio')}</NavLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className='gap-1 px-2 pb-2'>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className='hover:bg-sidebar-accent data-active:hover:bg-sidebar-accent h-10 gap-2 rounded-xl bg-transparent px-2 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:p-0! data-active:bg-transparent'
              isActive={isSettingsActive}
              render={<Link href='/dashboard/settings' />}
              size='lg'
              tooltip={t('settings')}
            >
              <span className='flex size-8 shrink-0 items-center justify-center'>
                <Settings2 aria-hidden='true' className='size-4' />
              </span>
              <NavLabel>{t('settings')}</NavLabel>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
