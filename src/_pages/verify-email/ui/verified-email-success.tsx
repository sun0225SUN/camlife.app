'use client'

import { CircleCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { useRouter } from '@/shared/i18n/navigation'
import { Button } from '@/shared/ui/button'
import { AuthFormCard } from '@/widgets/auth-shell'

export function VerifiedEmailSuccess({ email }: { email: string }) {
  const t = useTranslations('auth')
  const router = useRouter()

  useEffect(() => {
    const timer = window.setTimeout(() => router.replace('/dashboard'), 1800)
    return () => window.clearTimeout(timer)
  }, [router])

  return (
    <AuthFormCard
      title={t('verified')}
      description={t('verified-description', { email })}
      icon={
        <span className='flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600'>
          <CircleCheck
            aria-hidden='true'
            className='size-6'
            strokeWidth={1.8}
          />
        </span>
      }
    >
      <div className='flex flex-col gap-3 px-6 pt-5 pb-6'>
        <p role='status' className='text-muted-foreground text-center text-sm'>
          {t('verified-redirecting')}
        </p>
        <Button
          type='button'
          size='lg'
          onClick={() => router.replace('/dashboard')}
        >
          {t('continue')}
        </Button>
      </div>
    </AuthFormCard>
  )
}
