import { Button, Heading, Link, render, Text } from 'react-email'
import type { MailLocale } from '../locale'
import type { MailMessage } from '../send'
import { EmailFrame } from './email-frame'

interface ActivationEmailProps {
  locale: MailLocale
  subject: string
  body: string
  actionLabel: string
  url: string
  brandLogoUrl: string
  secondaryLink?: { label: string; url: string }
  showRawUrl?: boolean
}

export function ActivationEmail({
  locale,
  subject,
  body,
  actionLabel,
  url,
  brandLogoUrl,
  secondaryLink,
  showRawUrl = true,
}: ActivationEmailProps) {
  return (
    <EmailFrame
      locale={locale}
      preview={subject}
      brandLogoUrl={brandLogoUrl}
      label={locale === 'zh' ? '账号通知' : 'Account notice'}
    >
      <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
        {locale === 'zh' ? '安全通知' : 'SECURITY'}
      </Text>
      <Heading as='h1' className='font-30 text-fg m-0 mb-4 font-sans'>
        {subject}
      </Heading>
      <Text className='font-16 text-fg-2 m-0 mb-7 font-sans'>{body}</Text>
      <Button
        href={url}
        className='bg-fg font-14 text-fg-inverted inline-block rounded-md px-6 py-3 text-center font-sans leading-6 font-semibold'
      >
        {actionLabel}
      </Button>
      {secondaryLink && (
        <Text className='font-13 text-fg-3 mt-5 mb-0 font-sans'>
          <Link href={secondaryLink.url} className='text-fg underline'>
            {secondaryLink.label}
          </Link>
        </Text>
      )}
      {showRawUrl && (
        <Text className='font-13 text-fg-3 mt-7 mb-0 font-sans break-all'>
          {locale === 'zh'
            ? '如果按钮无法使用，请复制此链接到浏览器：'
            : 'If the button does not work, copy this link into your browser:'}
          <br />
          <Link href={url} className='text-fg-2 underline'>
            {url}
          </Link>
        </Text>
      )}
    </EmailFrame>
  )
}

export async function renderActivationEmail(
  props: ActivationEmailProps,
): Promise<MailMessage> {
  const html = await render(<ActivationEmail {...props} />)
  const text = [
    props.subject,
    props.body,
    `${props.actionLabel}: ${props.url}`,
    ...(props.secondaryLink
      ? [`${props.secondaryLink.label}: ${props.secondaryLink.url}`]
      : []),
  ].join('\n\n')

  return { subject: props.subject, html, text }
}
