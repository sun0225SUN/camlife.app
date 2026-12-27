import { connection } from 'next/server'
import { getLocale } from 'next-intl/server'
import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { destinationForUser } from '@/shared/auth/destination'
import { getSession } from '@/shared/auth/index.server'
import { redirect } from '@/shared/i18n/navigation'
import { AuthShell } from '@/widgets/auth-shell'

export const metadata = { robots: { index: false, follow: false } }

export const instant = false

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      {children}
    </AuthShell>
  )
}

async function RedirectIfSignedIn() {
  await connection()
  const locale = await getLocale()
  const session = await getSession()

  if (session) {
    redirect({ href: destinationForUser(), locale })
  }

  return null
}
