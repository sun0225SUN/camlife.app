import { getLocale } from 'next-intl/server'
import { getSession } from '@/shared/auth/index.server'
import { getConnectedSocialAccounts } from '@/shared/auth/social-accounts'
import { redirect } from '@/shared/i18n/navigation'
import { Skeleton } from '@/shared/ui/skeleton'
import { AccountSettings } from './account-settings'

export function DashboardSettingsLoading() {
  return (
    <div
      aria-hidden='true'
      className='h-full min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 lg:px-12 lg:py-10'
    >
      <div className='mx-auto flex w-full max-w-5xl flex-col gap-8'>
        <div className='flex flex-col gap-2'>
          <Skeleton className='h-9 w-48' />
          <Skeleton className='h-5 w-80 max-w-full' />
        </div>
        <Skeleton className='h-9 w-52 rounded-full' />
        <div className='flex flex-col gap-4'>
          <Skeleton className='h-6 w-24' />
          <div className='overflow-hidden rounded-2xl border'>
            <Skeleton className='h-52 rounded-none' />
          </div>
          <Skeleton className='h-32 rounded-2xl' />
        </div>
      </div>
    </div>
  )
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
