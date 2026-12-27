'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link, usePathname } from '@/shared/i18n/navigation'

export function AuthShell({ children }: { children: ReactNode }) {
  const t = useTranslations('auth')
  const pathname = usePathname()
  const showAgreement = !pathname.endsWith('/verify-email')

  return (
    <main className='bg-muted flex min-h-svh w-full items-center justify-center p-6 md:p-10'>
      <div className='flex w-full max-w-sm flex-col gap-6'>
        {children}
        {showAgreement ? (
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
        ) : null}
      </div>
    </main>
  )
}
