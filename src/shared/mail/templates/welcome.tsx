import {
  Button,
  Column,
  Heading,
  Row,
  render,
  Section,
  Text,
} from 'react-email'
import type { MailLocale } from '../locale'
import type { MailMessage } from '../send'
import { EmailFrame } from './email-frame'

const copyByLocale = {
  en: {
    subject: 'Welcome to Camlife',
    greeting: (name: string) => (name ? `Hi ${name},` : 'Welcome aboard,'),
    intro:
      'Your account is ready. Open your workspace and start organizing your photos.',
    highlightsTitle: 'You can start here',
    highlights: [
      'Manage your account and profile from your dashboard.',
      'Browse your photo collection in one place.',
      'Switch between English and Chinese whenever you like.',
    ],
    cta: 'Open dashboard',
    closing: 'Need help? Reply to this email and we’ll be glad to help.',
  },
  zh: {
    subject: '欢迎加入 Camlife',
    greeting: (name: string) =>
      name ? `你好，${name}：` : '欢迎加入 Camlife：',
    intro: '你的账号已经准备就绪。打开工作台，开始整理和浏览你的照片。',
    highlightsTitle: '可以从这里开始',
    highlights: [
      '在控制台管理账号和个人资料。',
      '在一个地方浏览你的照片收藏。',
      '随时切换中文和英文界面。',
    ],
    cta: '进入控制台',
    closing: '需要帮助？直接回复这封邮件，我们很乐意协助你。',
  },
} as const

interface WelcomeEmailProps {
  locale: MailLocale
  name?: string
  url: string
  brandLogoUrl: string
}

export function WelcomeEmail({
  locale,
  name,
  url,
  brandLogoUrl,
}: WelcomeEmailProps) {
  const copy = copyByLocale[locale]
  const greeting = copy.greeting(name?.trim() ?? '')

  return (
    <EmailFrame
      locale={locale}
      preview={copy.intro}
      brandLogoUrl={brandLogoUrl}
      label={locale === 'zh' ? '欢迎邮件' : 'Welcome'}
    >
      <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
        {locale === 'zh' ? '欢迎使用 Camlife' : 'YOUR CAMLIFE ACCOUNT'}
      </Text>
      <Heading as='h1' className='font-30 text-fg m-0 mb-4 font-sans'>
        {copy.subject}
      </Heading>
      <Text className='font-16 text-fg m-0 mb-2 font-sans'>{greeting}</Text>
      <Text className='font-16 text-fg-2 m-0 mb-7 font-sans'>{copy.intro}</Text>
      <Text className='font-14 text-fg m-0 mb-3 font-sans font-semibold'>
        {copy.highlightsTitle}
      </Text>
      {copy.highlights.map((item, index) => (
        <Row key={item} className='mb-3'>
          <Column className='w-9 pr-3 align-top'>
            <Section className='border-stroke-strong rounded-md border text-center'>
              <Text className='font-11 text-fg-3 m-0 py-1 font-sans'>
                {String(index + 1).padStart(2, '0')}
              </Text>
            </Section>
          </Column>
          <Column>
            <Text className='font-14 text-fg-2 m-0 py-1 font-sans'>{item}</Text>
          </Column>
        </Row>
      ))}
      <Section className='border-stroke mt-6 border-t pt-6'>
        <Button
          href={url}
          className='bg-fg font-14 text-fg-inverted inline-block rounded-md px-6 py-3 text-center font-sans leading-6 font-semibold'
        >
          {copy.cta}
        </Button>
      </Section>
      <Text className='font-13 text-fg-3 mt-6 mb-0 font-sans'>
        {copy.closing}
      </Text>
    </EmailFrame>
  )
}

export async function renderWelcomeEmail(
  props: WelcomeEmailProps,
): Promise<MailMessage> {
  const copy = copyByLocale[props.locale]
  const greeting = copy.greeting(props.name?.trim() ?? '')
  const text = [
    copy.subject,
    greeting,
    copy.intro,
    [copy.highlightsTitle, ...copy.highlights.map((item) => `- ${item}`)].join(
      '\n',
    ),
    `${copy.cta}: ${props.url}`,
    copy.closing,
  ].join('\n\n')
  const html = await render(<WelcomeEmail {...props} />)

  return { subject: copy.subject, html, text }
}
