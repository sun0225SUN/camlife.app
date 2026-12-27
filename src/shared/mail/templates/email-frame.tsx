import type { ReactNode } from 'react'
import {
  Body,
  Column,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from 'react-email'
import type { MailLocale } from '../locale'
import { emailTailwindTheme, emailTailwindUtilities } from './theme'
import { BarebonesFonts } from './theme-fonts'

export function EmailFrame({
  locale,
  preview,
  brandLogoUrl,
  label,
  children,
}: {
  locale: MailLocale
  preview: string
  brandLogoUrl: string
  label: string
  children: ReactNode
}) {
  return (
    <Tailwind theme={emailTailwindTheme} utility={emailTailwindUtilities}>
      <Html lang={locale}>
        <Head>
          <meta charSet='UTF-8' />
          <meta name='viewport' content='width=device-width, initial-scale=1' />
          <BarebonesFonts />
        </Head>
        <Preview>{preview}</Preview>
        <Body className='bg-bg m-0 font-sans'>
          <Container className='mx-auto w-full max-w-140 px-6 pt-8 pb-10 max-[600px]:px-4 max-[600px]:pt-5'>
            <Section className='border-stroke-strong bg-bg rounded-xl border'>
              <Section className='px-8 py-5 max-[600px]:px-5'>
                <Row>
                  <Column className='w-1/2 align-middle'>
                    <Img
                      src={brandLogoUrl}
                      alt='Camlife'
                      width={120}
                      className='block'
                    />
                  </Column>
                  <Column align='right' className='w-1/2 align-middle'>
                    <Text className='font-11 text-fg-3 m-0 text-right font-sans tracking-wider uppercase'>
                      {label}
                    </Text>
                  </Column>
                </Row>
              </Section>
              <Section className='border-stroke border-t px-8 py-9 max-[600px]:px-5 max-[600px]:py-7'>
                {children}
              </Section>
              <Section className='border-stroke border-t px-8 py-4 max-[600px]:px-5'>
                <Text className='font-13 text-fg-3 m-0 font-sans'>
                  {locale === 'zh'
                    ? '此邮件与您的 Camlife 账号有关。'
                    : 'This message is about your Camlife account.'}
                </Text>
              </Section>
            </Section>
          </Container>
        </Body>
      </Html>
    </Tailwind>
  )
}
