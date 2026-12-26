import type { ReactNode } from 'react'
import { isSuperAdmin } from '@/shared/auth'
import type { Session } from '@/shared/auth/index.server'
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar'
import { Skeleton } from '@/shared/ui/skeleton'
import { Toaster } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { normalizeUserRole } from '../model/roles'
import { AppSidebar } from './app-sidebar'
import { UsersCache } from './users-table'

export function DashboardShell({
  children,
  session,
}: {
  children: ReactNode
  session: Session
}) {
  const user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
    role: normalizeUserRole(session.user.role),
  }

  return (
    <Toaster timeout={3500}>
      <TooltipProvider>
        <SidebarProvider
          className='bg-background [--sidebar:var(--background)] md:h-svh md:overflow-hidden'
          defaultOpen={false}
        >
          <AppSidebar user={user} />
          <SidebarInset className='border-border min-h-0 overflow-hidden md:border md:h-[calc(100svh-1rem)]'>
            {isSuperAdmin(user.role) ? (
              <UsersCache currentUserId={user.id}>{children}</UsersCache>
            ) : (
              children
            )}
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </Toaster>
  )
}

export function DashboardLoading() {
  return (
    <div
      aria-hidden='true'
      className='bg-background flex h-svh md:py-2 md:pr-2'
    >
      <div className='hidden w-18 shrink-0 flex-col gap-6 p-4 pt-2 md:flex'>
        <div className='flex h-10 items-center gap-2 px-1'>
          <Skeleton className='size-6 rounded-full' />
        </div>
        <div className='flex flex-col gap-1'>
          <Skeleton className='size-8 rounded-lg' />
          <div className='flex h-8 items-center gap-2 px-2'>
            <Skeleton className='size-4' />
          </div>
        </div>
        <div className='mt-auto flex items-center gap-2'>
          <Skeleton className='size-8 rounded-lg' />
        </div>
      </div>
      <div className='bg-background border-border flex-1 md:rounded-xl md:border'>
        <div className='flex h-12 items-center justify-between border-b px-5'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-7 w-32 rounded-full md:w-48' />
        </div>
      </div>
    </div>
  )
}
