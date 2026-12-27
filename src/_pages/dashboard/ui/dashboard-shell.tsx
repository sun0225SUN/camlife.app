import type { ReactNode } from 'react'
import { isSuperAdmin } from '@/shared/auth'
import type { Session } from '@/shared/auth/index.server'
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar'
import { Skeleton } from '@/shared/ui/skeleton'
import { Toaster } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { normalizeUserRole } from '../model/roles'
import { AppSidebar } from './app-sidebar'
import { DashboardLoadingRoute } from './dashboard-loading-route'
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
          defaultOpen
        >
          <AppSidebar user={user} />
          <SidebarInset className='border-border min-h-0 overflow-hidden md:h-[calc(100svh-1rem)] md:border'>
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
    <div aria-hidden='true' className='bg-background flex h-svh'>
      <aside className='border-sidebar-border hidden w-64 shrink-0 flex-col border-r p-4 md:flex'>
        <div className='flex h-10 items-center gap-2 px-2'>
          <Skeleton className='size-7 rounded-full' />
          <Skeleton className='h-4 w-20' />
        </div>
        <div className='mt-3 flex h-9 items-center gap-3 rounded-md border px-3'>
          <Skeleton className='size-4 rounded-sm' />
          <Skeleton className='h-4 w-14' />
        </div>
        <div className='mt-3 flex h-8 items-center gap-3 rounded-md px-3'>
          <Skeleton className='size-4 rounded-sm' />
          <Skeleton className='h-4 w-16' />
        </div>
        <div className='mt-4 flex flex-col gap-1'>
          <Skeleton className='mx-2 mb-1 h-4 w-20' />
          <div className='flex h-8 items-center gap-3 px-3'>
            <Skeleton className='size-4 rounded-sm' />
            <Skeleton className='h-4 w-16' />
          </div>
          <div className='flex h-8 items-center gap-3 px-3'>
            <Skeleton className='size-4 rounded-sm' />
            <Skeleton className='h-4 w-12' />
          </div>
        </div>
        <div className='mt-4 flex flex-col gap-1'>
          <Skeleton className='mx-2 mb-1 h-4 w-10' />
          <div className='flex h-8 items-center gap-3 px-3'>
            <Skeleton className='size-4 rounded-sm' />
            <Skeleton className='h-4 w-14' />
          </div>
        </div>
        <div className='mt-auto flex flex-col gap-2'>
          <div className='flex h-10 items-center gap-3 px-2'>
            <Skeleton className='size-4 rounded-sm' />
            <Skeleton className='h-4 w-16' />
          </div>
          <div className='flex h-12 items-center gap-3 rounded-xl px-2'>
            <Skeleton className='size-8 rounded-full' />
            <div className='flex flex-1 flex-col gap-1'>
              <Skeleton className='h-4 w-20' />
              <Skeleton className='h-3 w-28' />
            </div>
            <Skeleton className='size-4 rounded-sm' />
          </div>
        </div>
      </aside>
      <div className='border-border min-h-0 min-w-0 flex-1 overflow-hidden md:my-2 md:mr-2 md:h-[calc(100svh-1rem)] md:rounded-xl md:border md:border-l-0'>
        <DashboardLoadingRoute />
      </div>
    </div>
  )
}
