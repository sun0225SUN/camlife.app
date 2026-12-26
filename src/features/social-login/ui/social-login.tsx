'use client'

import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { signIn } from '@/shared/auth'
import type { SocialProviderName } from '@/shared/auth/providers'
import { getPathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-alert'
import { Spinner } from '@/shared/ui/spinner'
import {
  type LastAuthMethod,
  readLastAuthMethod,
  rememberLastAuthMethod,
} from '../model/last-used'
import { GithubIcon } from './github-icon'
import { GoogleIcon } from './google-icon'

export function SocialLogin({
  providers,
  returnPath,
  showLastUsed = false,
  onError,
}: {
  onError: (message: string | null) => void
  providers: SocialProviderName[]
  returnPath: '/sign-in' | '/sign-up'
  showLastUsed?: boolean
}) {
  const t = useTranslations('auth')
  const locale = useLocale()
  const [pendingProvider, setPendingProvider] =
    useState<SocialProviderName | null>(null)
  const [lastUsed, setLastUsed] = useState<LastAuthMethod | null>(null)

  useEffect(() => {
    setLastUsed(readLastAuthMethod())
  }, [])

  async function handleSocialLogin(provider: SocialProviderName) {
    onError(null)

    if (!providers.includes(provider)) {
      onError(t('social-not-configured'))
      return
    }

    rememberLastAuthMethod(provider)
    setLastUsed(provider)
    setPendingProvider(provider)

    try {
      const callbackURL = getPathname({ href: '/dashboard', locale })
      const response = await signIn.social({
        provider,
        callbackURL,
        errorCallbackURL: getPathname({ href: returnPath, locale }),
      })

      if (!response.error && response.data?.url) return
      onError(t('social-sign-in-error'))
    } catch {
      onError(t('network-error'))
    }
    setPendingProvider(null)
  }

  const providersToShow = [
    {
      provider: 'google' as const,
      icon: GoogleIcon,
      label: t('continue-with-google'),
    },
    {
      provider: 'github' as const,
      icon: GithubIcon,
      label: t('continue-with-github'),
    },
  ]

  return (
    <div className='flex flex-col gap-3'>
      {providersToShow.map(({ provider, icon: Icon, label }) => (
        <div className='relative' key={provider}>
          {showLastUsed && lastUsed === provider ? (
            <LastUsedBadge label={t('last-used')} />
          ) : null}
          <Button
            className='h-9 w-full cursor-pointer gap-2 rounded-lg text-sm font-medium shadow-none'
            aria-label={label}
            disabled={pendingProvider !== null}
            onClick={() => handleSocialLogin(provider)}
            type='button'
            variant='outline'
          >
            {pendingProvider === provider ? (
              <Spinner />
            ) : (
              <>
                <Icon />
                {label}
              </>
            )}
          </Button>
        </div>
      ))}
    </div>
  )
}

export function LastUsedBadge({
  label,
  className,
}: {
  label: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'bg-background text-muted-foreground pointer-events-none absolute -top-2.5 right-3 z-10 rounded-md border px-1.5 py-0.5 text-[11px] leading-none font-medium shadow-sm',
        className,
      )}
    >
      {label}
    </span>
  )
}

export function SocialLoginError() {
  const t = useTranslations('auth')
  const oauthError = useSearchParams().get('error')
  if (!oauthError) return null

  const fallback =
    oauthError === 'account_not_linked'
      ? t('account-not-linked')
      : t('social-sign-in-error')

  return <FormAlert message={fallback} />
}
