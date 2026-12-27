import { env } from '@/env'
import { prefixPathname } from '@/shared/i18n/pathname'
import {
  type MailMessage,
  mailConfigured,
  renderActivationEmail,
  renderPasswordResetEmail,
  renderWelcomeEmail,
  resolveMailLocale,
  sendMail,
} from '@/shared/mail'

const messages = {
  en: {
    verify: [
      'Verify your email for Camlife',
      'Confirm your email address to finish signing up. This link expires in one hour.',
      'Verify email',
    ],
    reset: [
      'Reset your Camlife password',
      'Choose a new password within one hour. If you didn’t request a reset, you can ignore this email.',
      'Reset password',
    ],
    existing: [
      'You already have a Camlife account',
      'Someone tried to sign up with this email. If that was you, sign in or reset your password. Otherwise you can ignore this message.',
      'Sign in',
    ],
    forgot: 'Forgot password?',
  },
  zh: {
    verify: [
      '验证你的 Camlife 邮箱',
      '请在一小时内点击下方按钮，完成邮箱验证和注册。',
      '验证邮箱',
    ],
    reset: [
      '重置你的 Camlife 密码',
      '请在一小时内设置新密码。如果你没有申请重置密码，请忽略此邮件。',
      '重置密码',
    ],
    existing: [
      '你已有 Camlife 账号',
      '有人尝试用此邮箱注册。如果是你本人，请直接登录或重置密码。否则请忽略此邮件。',
      '登录',
    ],
    forgot: '忘记密码？',
  },
} as const

type Mail =
  | { type: 'verify' | 'reset'; url: string }
  | { type: 'existing' }
  | { type: 'welcome'; name?: string }

export { mailConfigured }

export async function authEmail(
  mail: Mail,
  request?: Request,
): Promise<MailMessage> {
  const locale = resolveMailLocale(request)
  const origin = new URL(env.BETTER_AUTH_URL).origin

  if (mail.type === 'welcome') {
    const dashboardUrl = new URL(prefixPathname('/dashboard', locale), origin)
    return renderWelcomeEmail({
      locale,
      name: mail.name,
      url: dashboardUrl.href,
      brandLogoUrl: new URL('/brand/camlife-email-logo.png', origin).href,
    })
  }

  const [subject, body, actionLabel] = messages[locale][mail.type]
  const existing = mail.type === 'existing'
  const url = existing
    ? new URL(prefixPathname('/sign-in', locale), origin)
    : new URL(mail.url)

  if (!existing) {
    const path = mail.type === 'verify' ? '/verify-email' : '/reset-password'
    url.searchParams.set('callbackURL', prefixPathname(path, locale))
  }

  const templateProps = {
    locale,
    subject,
    body,
    actionLabel,
    url: url.href,
    brandLogoUrl: new URL('/brand/camlife-email-logo.png', origin).href,
  }

  if (mail.type === 'reset') {
    return renderPasswordResetEmail(templateProps)
  }

  return renderActivationEmail({
    ...templateProps,
    showRawUrl: !existing,
    secondaryLink: existing
      ? {
          label: messages[locale].forgot,
          url: origin + prefixPathname('/forgot-password', locale),
        }
      : undefined,
  })
}

export async function sendAuthEmail(to: string, mail: Mail, request?: Request) {
  await sendMail({
    to,
    message: await authEmail(mail, request),
    previewTag: mail.type,
  })
}
