import Script from 'next/script'
import { env } from '@/env'

function umamiOrigin() {
  const url = env.NEXT_PUBLIC_UMAMI_URL?.replace(/\/$/, '')
  if (!url) return ''
  return url.startsWith('http://') || url.startsWith('https://')
    ? url
    : `https://${url}`
}

export function UmamiAnalytics() {
  if (env.NODE_ENV === 'development') return null

  const websiteId = env.NEXT_PUBLIC_UMAMI_WEBSITE_ID
  const origin = umamiOrigin()
  if (!websiteId || !origin) return null

  return (
    <>
      <Script
        defer
        src={`${origin}/recorder.js`}
        data-website-id={websiteId}
        strategy='afterInteractive'
      />
      <Script
        defer
        src={`${origin}/script.js`}
        data-website-id={websiteId}
        strategy='afterInteractive'
      />
    </>
  )
}
