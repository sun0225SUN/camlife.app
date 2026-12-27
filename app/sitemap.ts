import type { MetadataRoute } from 'next'
import { siteOrigin } from '@/shared/seo'

const publicPaths = [
  '/',
  '/explore',
  '/recent',
  '/shuffle',
  '/nearby',
  '/faraway',
  '/playground',
  '/privacy',
  '/terms',
]

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.flatMap((path) => {
    const languages = {
      en: `${siteOrigin}${path}`,
      zh: `${siteOrigin}/zh${path}`,
      'x-default': `${siteOrigin}${path}`,
    }
    return [
      { url: `${siteOrigin}${path}`, alternates: { languages } },
      { url: `${siteOrigin}/zh${path}`, alternates: { languages } },
    ]
  })
}
