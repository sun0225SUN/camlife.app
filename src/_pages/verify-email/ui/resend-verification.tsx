'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { sendVerificationEmail } from '@/shared/auth'
import { getPathname } from '@/shared/i18n/navigation'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-alert'

export function ResendVerification({ email }: { email: string }) {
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
      const response = await sendVerificationEmail({
        email,
        callbackURL: getPathname({ href: '/verify-email', locale }),
      })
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
    <div className='flex flex-col gap-3 px-6'>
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
    </div>
  )
}
