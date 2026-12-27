import { Button, Heading, Section, Text } from 'react-email'
import { EmailFrame } from './email-frame'

const baseUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://camlife.app'

interface ProductUpdateEmailProps {
  companyName: string
  url: string
}

export const ProductUpdateEmail = ({
  companyName,
  url,
}: ProductUpdateEmailProps) => (
  <EmailFrame
    locale='en'
    preview={`Product update: what's new at ${companyName}`}
    brandLogoUrl={`${baseUrl}/brand/camlife-email-logo.png`}
    label='Product update'
  >
    <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
      Product update
    </Text>
    <Heading as='h1' className='font-30 text-fg m-0 mb-4 font-sans'>
      What&apos;s new at {companyName}
    </Heading>
    <Text className='font-16 text-fg-2 m-0 mb-6 font-sans'>
      A few thoughtful improvements to help you stay organized and move through
      your work with less friction.
    </Text>

    <Section className='border-stroke-strong rounded-md border px-5 py-4'>
      <Text className='font-14 text-fg m-0 mb-1 font-sans font-semibold'>
        Faster everyday workflows
      </Text>
      <Text className='font-13 text-fg-2 m-0 font-sans'>
        Clearer navigation and more helpful defaults make common tasks easier to
        find and finish.
      </Text>
    </Section>
    <Section className='border-stroke-strong mt-3 rounded-md border px-5 py-4'>
      <Text className='font-14 text-fg m-0 mb-1 font-sans font-semibold'>
        A more useful overview
      </Text>
      <Text className='font-13 text-fg-2 m-0 font-sans'>
        Your latest activity and key details are easier to scan from one place.
      </Text>
    </Section>

    <Section className='border-stroke mt-6 border-t pt-6'>
      <Button
        href={url}
        className='bg-fg font-14 text-fg-inverted inline-block rounded-md px-6 py-3 text-center font-sans leading-6 font-semibold'
      >
        Explore updates
      </Button>
    </Section>
  </EmailFrame>
)

ProductUpdateEmail.PreviewProps = {
  companyName: 'Camlife',
  url: 'https://example.com/',
} satisfies ProductUpdateEmailProps

export default ProductUpdateEmail
