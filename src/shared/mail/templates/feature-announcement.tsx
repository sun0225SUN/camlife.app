import { Button, Heading, Link, Section, Text } from 'react-email'
import { EmailFrame } from './email-frame'

const baseUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://camlife.app'

interface FeatureAnnouncementEmailProps {
  companyName: string
  url: string
}

export const FeatureAnnouncementEmail = ({
  companyName,
  url,
}: FeatureAnnouncementEmailProps) => (
  <EmailFrame
    locale='en'
    preview={`Release notes from ${companyName}`}
    brandLogoUrl={`${baseUrl}/brand/camlife-email-logo.png`}
    label='Product update'
  >
    <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
      What&apos;s new
    </Text>
    <Heading as='h1' className='font-30 text-fg m-0 mb-4 font-sans'>
      Release notes
    </Heading>
    <Text className='font-16 text-fg-2 m-0 mb-7 font-sans'>
      The latest improvements from {companyName}, gathered in one place.
    </Text>

    <Section className='border-stroke border-t pt-5'>
      <Text className='font-16 text-fg m-0 mb-2 font-sans font-semibold'>
        A smoother way to work
      </Text>
      <Text className='font-14 text-fg-2 m-0 mb-4 font-sans'>
        We made everyday actions clearer and reduced the steps between opening
        your workspace and getting things done.
      </Text>
      <Link href={url} className='font-14 text-fg font-sans underline'>
        Read the release notes
      </Link>
    </Section>

    <Section className='border-stroke mt-6 border-t pt-6'>
      <Button
        href={url}
        className='bg-fg font-14 text-fg-inverted inline-block rounded-md px-6 py-3 text-center font-sans leading-6 font-semibold'
      >
        Open dashboard
      </Button>
    </Section>
  </EmailFrame>
)

FeatureAnnouncementEmail.PreviewProps = {
  companyName: 'Camlife',
  url: 'https://example.com/',
} satisfies FeatureAnnouncementEmailProps

export default FeatureAnnouncementEmail
