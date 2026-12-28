'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link, usePathname } from '@/shared/i18n/navigation'
import { EtherealShadow } from '@/shared/ui/ethereal-shadow'
import { GridPattern } from '@/shared/ui/grid-pattern'

export function AuthAgreement() {
  const t = useTranslations('auth')

  return (
    <p className='text-muted-foreground [&>a:hover]:text-primary text-center text-sm leading-normal [&>a]:whitespace-nowrap [&>a]:underline [&>a]:underline-offset-4'>
      {t.rich('agreement', {
        terms: (text) => (
          <Link href='/terms' target='_blank' rel='noopener noreferrer'>
            {text}
          </Link>
        ),
        privacy: (text) => (
          <Link href='/privacy' target='_blank' rel='noopener noreferrer'>
            {text}
          </Link>
        ),
      })}
    </p>
  )
}

export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const showAgreement = !pathname.endsWith('/verify-email')

  return (
    <main className='relative isolate flex min-h-svh w-full items-center justify-center p-6 md:p-10'>
      <div className='relative z-10 flex w-full max-w-sm flex-col gap-6'>
        {children}
        {showAgreement ? <AuthAgreement /> : null}
      </div>
      <div className='absolute inset-0 -z-10 dark:hidden'>
        <GridPattern
          width={20}
          height={20}
          x={-1}
          y={-1}
          className='mask-[linear-gradient(to_bottom_right,white,transparent,transparent)]'
        />
      </div>
      <div className='absolute inset-0 -z-10 hidden dark:block'>
        <EtherealShadow
          color='rgba(128, 128, 128, 1)'
          animation={{ scale: 100, speed: 90 }}
          noise={{ opacity: 1, scale: 1.2 }}
          sizing='fill'
        />
      </div>
    </main>
  )
}
