'use server'

import { headers } from 'next/headers'
import { getLocale } from 'next-intl/server'
import { getPathname } from '@/shared/i18n/navigation'
import type { SocialProviderName } from './providers'
import { auth, enabledSocialProviders, getSession } from './server'

function isSocialProvider(value: string): value is SocialProviderName {
  return value === 'google' || value === 'github'
}

export async function connectSocialAccount(providerValue: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  if (!isSocialProvider(providerValue)) return { error: 'invalid' as const }
  if (!enabledSocialProviders.includes(providerValue)) {
    return { error: 'unavailable' as const }
  }

  const locale = await getLocale()
  const pathname = getPathname({ locale, href: '/dashboard/settings' })
  const callbackURL = `${pathname}?account-link=connected`
  const errorCallbackURL = `${pathname}?account-link=error`

  try {
    const result = await auth.api.linkSocialAccount({
      body: { provider: providerValue, callbackURL, errorCallbackURL },
      headers: await headers(),
    })
    return { url: result.url }
  } catch {
    return { error: 'failed' as const }
  }
}

export async function disconnectSocialAccount(accountId: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }

  try {
    const requestHeaders = await headers()
    const accounts = await auth.api.listUserAccounts({
      headers: requestHeaders,
    })
    const account = accounts.find((item) => item.id === accountId)
    if (!account || !isSocialProvider(account.providerId)) {
      return { error: 'invalid' as const }
    }
    if (accounts.length < 2) return { error: 'last-account' as const }

    await auth.api.unlinkAccount({
      body: { accountId: account.id },
      headers: requestHeaders,
    })
    return { ok: true as const, canDisconnect: accounts.length > 2 }
  } catch {
    return { error: 'failed' as const }
  }
}
