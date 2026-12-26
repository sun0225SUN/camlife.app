import { getLocale, getTranslations } from 'next-intl/server'
import { isAdmin } from '@/shared/auth'
import { getSession } from '@/shared/auth/index.server'
import { redirect } from '@/shared/i18n/navigation'
import { AuthFormCard, AuthSwitchLink } from '@/widgets/auth-shell'
import { ResendVerification } from './resend-verification'

export async function VerifyEmail({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const t = await getTranslations('auth')
  if ('error' in params) {
    return (
      <AuthFormCard title={t('invalid-link')} description={t('invalid-verify')}>
        <AuthSwitchLink href='/sign-in' label={t('back-to-sign-in')} />
      </AuthFormCard>
    )
  }
  const session = await getSession()
  if (session && !session.user.emailVerified) {
    return (
      <AuthFormCard
        title={t('check-email')}
        description={t('verify-sent', { email: session.user.email })}
      >
        <ResendVerification email={session.user.email} />
      </AuthFormCard>
    )
  }
  if (!session?.user.emailVerified) {
    return (
      <AuthFormCard title={t('verify-title')} description={t('verify-again')}>
        <AuthSwitchLink href='/sign-in' label={t('back-to-sign-in')} />
      </AuthFormCard>
    )
  }
  const locale = await getLocale()
  return redirect({
    href: isAdmin(session.user.role) ? '/dashboard' : '/',
    locale,
  })
}
