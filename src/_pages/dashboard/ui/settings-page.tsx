import { getLocale } from 'next-intl/server'
import { getSession } from '@/shared/auth/index.server'
import { getConnectedSocialAccounts } from '@/shared/auth/social-accounts'
import { redirect } from '@/shared/i18n/navigation'
import { AccountSettings } from './account-settings'
import { DashboardSettingsSkeleton } from './dashboard-panel-loading'

export function DashboardSettingsLoading() {
  return <DashboardSettingsSkeleton />
}

export async function DashboardSettingsPage() {
  const session = await getSession()

  if (!session) {
    return redirect({ href: '/sign-in', locale: await getLocale() })
  }

  const socialAccounts = await getConnectedSocialAccounts()

  return (
    <AccountSettings
      createdAt={session.user.createdAt}
      email={session.user.email}
      image={session.user.image}
      name={session.user.name}
      camlifeId={session.user.camlifeId}
      socialAccounts={socialAccounts.accounts}
      canDisconnectSocialAccounts={socialAccounts.canDisconnect}
      socialProviders={socialAccounts.providers}
      enabledSocialProviders={socialAccounts.enabledProviders}
    />
  )
}
