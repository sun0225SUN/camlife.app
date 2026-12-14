import { cookies } from 'next/headers'
import { type ReactNode, Suspense } from 'react'
import { canManageUsers, normalizeUserRole } from '@/shared/auth'
import type { Session } from '@/shared/auth/index.server'
import { cn } from '@/shared/lib/cn'
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar'
import { Skeleton } from '@/shared/ui/skeleton'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { AppSidebar } from './app-sidebar'
import { UsersCache } from './users-table'

async function getSidebarDefaultOpen() {
  return (await cookies()).get('sidebar_state')?.value === 'true'
}

export async function DashboardShell({
  children,
  session,
}: {
  children: ReactNode
  session: Session
}) {
  const defaultOpen = await getSidebarDefaultOpen()

  const user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
    role: normalizeUserRole(session.user.role),
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        className='md:h-svh md:overflow-hidden'
        defaultOpen={defaultOpen}
      >
        <AppSidebar user={user} />
        <SidebarInset className='min-h-0 overflow-hidden md:h-[calc(100svh-1rem)]'>
          {canManageUsers(user.role) ? (
            <UsersCache currentUserId={user.id}>{children}</UsersCache>
          ) : (
            children
          )}
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export function DashboardLoading() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SavedSidebarSkeleton />
    </Suspense>
  )
}

async function SavedSidebarSkeleton() {
  return <DashboardSkeleton expanded={await getSidebarDefaultOpen()} />
}

function DashboardSkeleton({ expanded = false }: { expanded?: boolean }) {
  return (
    <div aria-hidden='true' className='bg-sidebar flex h-svh md:py-2 md:pr-2'>
      <div
        className={cn(
          'hidden shrink-0 flex-col gap-6 p-4 pt-2 md:flex',
          expanded ? 'w-64' : 'w-18',
        )}
      >
        <div className='flex h-10 items-center gap-2 px-1'>
          <Skeleton className='size-6 rounded-full' />
          {expanded && <Skeleton className='h-6 w-32' />}
        </div>
        <div className='flex flex-col gap-1'>
          <Skeleton className={cn('h-8 rounded-lg', !expanded && 'w-8')} />
          <div className='flex h-8 items-center gap-2 px-2'>
            <Skeleton className='size-4' />
            {expanded && <Skeleton className='h-3 w-12' />}
          </div>
        </div>
        <div className='mt-auto flex items-center gap-2'>
          <Skeleton className='size-8 rounded-lg' />
          {expanded && <Skeleton className='h-4 w-24' />}
        </div>
      </div>
      <div className='bg-background dark:bg-card flex-1 md:rounded-xl md:border'>
        <div className='flex h-12 items-center justify-between border-b px-5'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-7 w-32 rounded-full md:w-48' />
        </div>
      </div>
    </div>
  )
}
