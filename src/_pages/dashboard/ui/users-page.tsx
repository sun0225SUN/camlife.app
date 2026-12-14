import { getLocale } from 'next-intl/server'
import { canManageUsers } from '@/shared/auth'
import { getSession } from '@/shared/auth/index.server'
import { redirect } from '@/shared/i18n/navigation'
import { UsersTable } from './users-table'

export async function DashboardUsersPage() {
  const session = await getSession()

  if (!session) {
    return redirect({ href: '/sign-in', locale: await getLocale() })
  }

  if (!canManageUsers(session.user.role)) {
    return redirect({ href: '/dashboard', locale: await getLocale() })
  }

  return <UsersTable currentUserId={session.user.id} />
}
