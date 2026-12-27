'use client'

import { createFormHook, revalidateLogic } from '@tanstack/react-form'
import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type ReactNode, Suspense, useEffect, useState } from 'react'
import type { ZodType } from 'zod'
import { SocialLogin, SocialLoginError } from '@/features/social-login'
import {
  type LastAuthMethod,
  readLastAuthMethod,
  rememberLastAuthMethod,
} from '@/features/social-login/model/last-used'
import { LastUsedBadge } from '@/features/social-login/ui/social-login'
import type { SocialProviderName } from '@/shared/auth/providers'
import { useRouter } from '@/shared/i18n/navigation'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-alert'
import { Separator } from '@/shared/ui/separator'
import { Spinner } from '@/shared/ui/spinner'
import { AuthFormCard } from './auth-form-card'
import { AuthInput } from './auth-input'
import { useAuthNavigation } from './auth-navigation'
import { AuthSwitchLink } from './auth-switch-link'
import { CheckEmail } from './check-email'
import { fieldContext, formContext, useFormContext } from './form-context'

type AuthMode = 'sign-in' | 'sign-up'

function AuthFields({
  children,
  leading,
  submitLabel,
  isNavigating = false,
  showLastUsed = false,
  lastUsedLabel,
}: {
  children: ReactNode
  leading?: ReactNode
  submitLabel: string
  isNavigating?: boolean
  showLastUsed?: boolean
  lastUsedLabel?: string
}) {
  const form = useFormContext()
  return (
    <form
      autoComplete='on'
      className='flex flex-col gap-4 px-6 pt-6 pb-4'
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        if (form.state.isSubmitting) return
        const element = event.currentTarget
        await form.handleSubmit()
        element
          .querySelector<HTMLInputElement>('input[aria-invalid="true"]')
          ?.focus()
      }}
    >
      {leading}
      {children}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => {
          const isLoading = isSubmitting || isNavigating
          return (
            <div className='relative'>
              {showLastUsed && lastUsedLabel ? (
                <LastUsedBadge label={lastUsedLabel} />
              ) : null}
              <Button
                className='h-9 w-full cursor-pointer rounded-lg text-sm font-medium'
                aria-label={submitLabel}
                disabled={isLoading}
                type='submit'
              >
                {isLoading ? (
                  <Spinner />
                ) : (
                  <>
                    {submitLabel}
                    <ChevronRight aria-hidden='true' data-icon='inline-end' />
                  </>
                )}
              </Button>
            </div>
          )
        }}
      </form.Subscribe>
    </form>
  )
}

function AuthForm({
  pendingEmail,
  onBack,
  mode,
  providers,
  isNavigating,
  children,
  error,
  onError,
}: {
  pendingEmail?: string
  onBack: () => void
  mode: AuthMode
  providers: SocialProviderName[]
  isNavigating: boolean
  children: ReactNode
  error: string | null | undefined
  onError: (message: string | null) => void
}) {
  const t = useTranslations('auth')
  const [lastUsed, setLastUsed] = useState<LastAuthMethod | null>(null)
  useEffect(() => {
    setLastUsed(readLastAuthMethod())
  }, [])
  if (pendingEmail)
    return <CheckEmail email={pendingEmail} purpose='verify' onBack={onBack} />
  const isSignIn = mode === 'sign-in'
  const submitLabel = isSignIn ? t('sign-in') : t('create-account')
  return (
    <AuthFormCard
      title={t(`${mode}-title`)}
      description={t(`${mode}-description`)}
    >
      <AuthFields
        lastUsedLabel={t('last-used')}
        leading={
          <>
            {error === undefined && (
              <Suspense fallback={null}>
                <SocialLoginError />
              </Suspense>
            )}
            {error && <FormAlert message={error} />}
            <SocialLogin
              providers={providers}
              returnPath={`/${mode}`}
              showLastUsed={isSignIn}
              onError={onError}
            />
            <div className='flex items-center gap-3'>
              <Separator className='flex-1' />
              <span className='text-muted-foreground text-xs'>{t('or')}</span>
              <Separator className='flex-1' />
            </div>
          </>
        }
        showLastUsed={isSignIn && lastUsed === 'email'}
        isNavigating={isNavigating}
        submitLabel={submitLabel}
      >
        {children}
      </AuthFields>
      <AuthSwitchLink
        hint={isSignIn ? t('no-account-yet') : t('already-have-account')}
        href={isSignIn ? '/sign-up' : '/sign-in'}
        label={isSignIn ? t('go-to-sign-up') : t('go-to-sign-in')}
      />
    </AuthFormCard>
  )
}

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { AuthInput },
  formComponents: { AuthForm, AuthFields },
})

export function useAuthForm<T extends { email: string; password: string }>({
  mode,
  defaultValues,
  schema,
  submit,
}: {
  mode: AuthMode
  defaultValues: T
  schema: ZodType<T, T>
  submit: (values: T) => Promise<{
    data: unknown
    error: { code?: string; status?: number } | null
  }>
}) {
  const router = useRouter()
  const { onSuccess } = useAuthNavigation()
  const [pendingEmail, setPendingEmail] = useState<string>()
  const [isNavigating, setIsNavigating] = useState(false)
  const t = useTranslations('auth')
  // Only the initial render may display a callback error from the URL.
  const [error, setError] = useState<string | null>()
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmitInvalid: () => setError(null),
    onSubmit: async ({ value }) => {
      const values = schema.parse(value)
      try {
        const response = await submit(values)
        if (
          response.error?.code === 'EMAIL_NOT_VERIFIED' ||
          (mode === 'sign-up' && !response.error && response.data)
        ) {
          setError(null)
          rememberLastAuthMethod('email')
          setPendingEmail(values.email)
          form.reset()
          return
        }
        if (response.error || !response.data) {
          setError(
            response.error?.status === 503
              ? t('mail-error')
              : response.error?.status === 429
                ? t('rate-limit')
                : t(`${mode}-error`),
          )
          return
        }
        rememberLastAuthMethod('email')
      } catch {
        setError(t('network-error'))
        return
      }
      setError(null)
      setIsNavigating(true)
      onSuccess?.()
      router.push('/dashboard')
      router.refresh()
    },
  })
  return {
    form,
    formProps: {
      mode,
      error,
      onError: setError,
      pendingEmail,
      isNavigating,
      onBack: () => setPendingEmail(undefined),
    },
  }
}
