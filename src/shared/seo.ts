import type { Metadata } from 'next'

export const siteOrigin = 'https://camlife.app'

export function pageMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: string
  path: string
  title: string
  description: string
}): Metadata {
  const localizedPath = locale === 'en' ? path : `/${locale}${path}`
  const englishPath = path || '/'
  const chinesePath = `/zh${path}`

  return {
    title,
    description,
    alternates: {
      canonical: localizedPath,
      languages: { en: englishPath, zh: chinesePath, 'x-default': englishPath },
    },
    openGraph: {
      title,
      description,
      url: localizedPath,
      images: ['/brand/camlife-og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/brand/camlife-og-image.png'],
    },
  }
}
