import 'server-only'

import { headers } from 'next/headers'
import type { SocialProviderName } from './providers'
import { auth, enabledSocialProviders } from './server'

const supportedProviders: SocialProviderName[] = ['google', 'github']

export async function getConnectedSocialAccounts() {
  const accounts = await auth.api.listUserAccounts({ headers: await headers() })
  const connected = accounts.flatMap((account) => {
    const provider = supportedProviders.find(
      (enabled) => enabled === account.providerId,
    )
    return provider ? [{ id: account.id, provider }] : []
  })
  return {
    accounts: connected,
    canDisconnect: accounts.length > 1,
    providers: supportedProviders,
    enabledProviders: enabledSocialProviders,
  }
}
