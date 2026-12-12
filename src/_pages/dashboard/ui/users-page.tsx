import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale } from 'next-intl/server'
import { getQueryClient, trpc } from '@/_app/trpc/server'
import { canManageUsers } from '@/shared/auth'
import { getSession } from '@/shared/auth/index.server'
import { redirect } from '@/shared/i18n/navigation'
import { UsersTable } from './users-table'

export async function DashboardUsersPage() {
  const locale = await getLocale()
  const session = await getSession()

  if (!session) {
    return redirect({ href: '/sign-in', locale })
  }

  if (!canManageUsers(session.user.role)) {
    return redirect({ href: '/dashboard', locale })
  }

  const queryClient = getQueryClient()
  await queryClient.prefetchQuery(trpc.users.list.queryOptions())

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UsersTable currentUserId={session.user.id} />
    </HydrationBoundary>
  )
}
