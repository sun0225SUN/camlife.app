import { Button, Heading, Section, Text } from 'react-email'
import { EmailFrame } from './email-frame'

const baseUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://camlife.app'

interface SubscriptionUpdateProps {
  companyName: string
  url: string
  userName: string
  planName: string
  planPrice: string
  cycleLabel: string
  nextBillingDate: string
}

export const SubscriptionUpdate = ({
  companyName,
  url,
  userName,
  planName,
  planPrice,
  cycleLabel,
  nextBillingDate,
}: SubscriptionUpdateProps) => (
  <EmailFrame
    locale='en'
    preview={`Your ${companyName} ${planName} subscription was updated`}
    brandLogoUrl={`${baseUrl}/brand/camlife-email-logo.png`}
    label='Subscription'
  >
    <Text className='font-11 text-fg-3 m-0 mb-3 font-sans tracking-wider uppercase'>
      Plan updated
    </Text>
    <Heading as='h1' className='font-30 text-fg m-0 mb-4 font-sans'>
      Your plan was updated
    </Heading>
    <Text className='font-16 text-fg-2 m-0 mb-6 font-sans'>
      Hi {userName}, your {companyName} subscription details are now up to date.
    </Text>

    <Section className='border-stroke-strong rounded-md border px-5 py-4'>
      <Text className='font-13 text-fg-3 m-0 mb-1 font-sans'>Current plan</Text>
      <Text className='font-14 text-fg m-0 mb-4 font-sans font-semibold'>
        {planName}
      </Text>
      <Text className='font-13 text-fg-3 m-0 mb-1 font-sans'>Billing</Text>
      <Text className='font-14 text-fg m-0 mb-4 font-sans'>
        {planPrice} per {cycleLabel}
      </Text>
      <Text className='font-13 text-fg-3 m-0 mb-1 font-sans'>Next charge</Text>
      <Text className='font-14 text-fg m-0 font-sans'>{nextBillingDate}</Text>
    </Section>

    <Section className='border-stroke mt-6 border-t pt-6'>
      <Button
        href={url}
        className='bg-fg font-14 text-fg-inverted inline-block rounded-md px-6 py-3 text-center font-sans leading-6 font-semibold'
      >
        Manage subscription
      </Button>
    </Section>
    <Text className='font-13 text-fg-3 mt-5 mb-0 font-sans'>
      Need help? Reply to this email and we&apos;ll be glad to help.
    </Text>
  </EmailFrame>
)

SubscriptionUpdate.PreviewProps = {
  companyName: 'Camlife',
  url: 'https://example.com/',
  userName: 'Alex',
  planName: 'Pro',
  planPrice: '$29',
  cycleLabel: 'month',
  nextBillingDate: 'April 22, 2026',
} satisfies SubscriptionUpdateProps

export default SubscriptionUpdate
