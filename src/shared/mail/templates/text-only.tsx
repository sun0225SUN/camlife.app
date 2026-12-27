import { Heading, Link, Text } from 'react-email'
import { EmailFrame } from './email-frame'

const baseUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://camlife.app'

const textOnlyParagraphs = [
  'This email keeps the message simple and easy to scan, with no hero image or primary button.',
  'Use it for concise product notes, receipts, account updates, and other messages where the words should stay front and center.',
]

interface TextOnlyEmailProps {
  companyName: string
  url: string
}

export const TextOnlyEmail = ({ companyName, url }: TextOnlyEmailProps) => (
  <EmailFrame
    locale='en'
    preview={`A note from ${companyName}`}
    brandLogoUrl={`${baseUrl}/brand/camlife-email-logo.png`}
    label='A note from Camlife'
  >
    <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
      Message
    </Text>
    <Heading as='h1' className='font-30 text-fg m-0 mb-5 font-sans'>
      A quick note from {companyName}
    </Heading>
    {textOnlyParagraphs.map((paragraph) => (
      <Text key={paragraph} className='font-16 text-fg-2 mt-0 mb-4 font-sans'>
        {paragraph}
      </Text>
    ))}
    <Text className='font-14 text-fg m-0 mt-6 font-sans'>
      <Link href={url} className='text-fg underline'>
        Open your account
      </Link>
    </Text>
    <Text className='font-13 text-fg-3 mt-7 mb-0 font-sans'>
      Thanks,
      <br />
      The Camlife team
    </Text>
  </EmailFrame>
)

TextOnlyEmail.PreviewProps = {
  companyName: 'Camlife',
  url: 'https://example.com/',
} satisfies TextOnlyEmailProps

export default TextOnlyEmail
