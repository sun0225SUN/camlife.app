import { getLocale } from 'next-intl/server'
import { getSession } from '@/shared/auth/index.server'
import { redirect } from '@/shared/i18n/navigation'
import { AccountSettings } from './account-settings'

export async function DashboardSettingsPage() {
  const session = await getSession()

  if (!session) {
    return redirect({ href: '/sign-in', locale: await getLocale() })
  }

  return (
    <AccountSettings
      createdAt={session.user.createdAt}
      email={session.user.email}
      image={session.user.image}
      name={session.user.name}
      camlifeId={session.user.camlifeId}
    />
  )
}
