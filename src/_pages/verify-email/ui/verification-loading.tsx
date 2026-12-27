'use client'

import { useTranslations } from 'next-intl'
import { LoadingDots } from '@/shared/ui/loading-dots'

export function VerificationLoading() {
  const t = useTranslations('auth')

  return (
    <div className='flex min-h-[45svh] items-center justify-center'>
      <LoadingDots label={t('verification-loading')} />
    </div>
  )
}
