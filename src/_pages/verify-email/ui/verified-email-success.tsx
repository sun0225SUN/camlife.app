'use client'

import { CircleCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { useRouter } from '@/shared/i18n/navigation'
import { LoadingDots } from '@/shared/ui/loading-dots'
import { AuthFormCard } from '@/widgets/auth-shell'

export function VerifiedEmailSuccess({
  destination,
  email,
}: {
  destination: '/' | '/dashboard'
  email: string
}) {
  const t = useTranslations('auth')
  const router = useRouter()
  const didCelebrate = useRef(false)

  useEffect(() => {
    if (didCelebrate.current) return
    didCelebrate.current = true
    let active = true

    async function celebrateAndContinue() {
      try {
        const { default: confetti } = await import('canvas-confetti')
        await Promise.all([
          confetti({
            angle: 60,
            colors: ['#17191c', '#e6b94a', '#a6c8ff', '#f4f4f5'],
            disableForReducedMotion: true,
            origin: { x: 0.18, y: 0.58 },
            particleCount: 65,
            spread: 72,
            startVelocity: 48,
            ticks: 165,
          }),
          confetti({
            angle: 120,
            colors: ['#17191c', '#e6b94a', '#a6c8ff', '#f4f4f5'],
            disableForReducedMotion: true,
            origin: { x: 0.82, y: 0.58 },
            particleCount: 65,
            spread: 72,
            startVelocity: 48,
            ticks: 165,
          }),
        ])
      } catch {
        // Continue to the destination if the animation cannot be loaded.
      }

      if (active) router.replace(destination)
    }

    void celebrateAndContinue()
    return () => {
      active = false
    }
  }, [destination, router])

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
      <div className='flex flex-col items-center gap-4 px-6 pt-5 pb-6'>
        <p className='text-muted-foreground text-center text-sm'>
          {t('verified-redirecting')}
        </p>
        <LoadingDots label={t('verified-redirecting')} />
      </div>
    </AuthFormCard>
  )
}
