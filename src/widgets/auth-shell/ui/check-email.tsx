'use client'

import { MailCheck } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { requestPasswordReset, sendVerificationEmail } from '@/shared/auth'
import { getPathname } from '@/shared/i18n/navigation'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-alert'
import { AuthFormCard } from './auth-form-card'
import { AuthSwitchLink } from './auth-switch-link'

export function CheckEmail({
  email,
  purpose,
  onBack,
}: {
  email: string
  purpose: 'verify' | 'reset'
  onBack: () => void
}) {
  const t = useTranslations('auth')
  const locale = useLocale()
  const [seconds, setSeconds] = useState(60)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!seconds) return
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  async function resend() {
    setSending(true)
    try {
      const response =
        purpose === 'verify'
          ? await sendVerificationEmail({
              email,
              callbackURL: getPathname({ href: '/verify-email', locale }),
            })
          : await requestPasswordReset({ email })
      if (response.error) setError(true)
      else {
        setError(false)
        setSeconds(60)
      }
    } catch {
      setError(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthFormCard
      title={t('check-email')}
      description={t(`${purpose}-sent`, { email })}
    >
      <div className='flex flex-col gap-3 px-6 pt-6 pb-4'>
        <MailCheck aria-hidden='true' className='mx-auto size-8' />
        <p className='text-muted-foreground text-center'>{t('spam')}</p>
        {error && <FormAlert message={t('mail-error')} />}
        <Button
          type='button'
          size='lg'
          disabled={sending || seconds > 0}
          onClick={resend}
        >
          {seconds ? t('resend-in', { seconds }) : t('resend')}
        </Button>
        <Button type='button' variant='link' onClick={onBack}>
          {t('change-email')}
        </Button>
      </div>
      <AuthSwitchLink
        href='/sign-in'
        label={t('back-to-sign-in')}
        onClick={onBack}
      />
    </AuthFormCard>
  )
}
