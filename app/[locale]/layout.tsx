import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { LocaleLayout } from '@/_app/ui/locale-layout'
import { routing } from '@/shared/i18n'
import { siteOrigin } from '@/shared/seo'

export default LocaleLayout

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const t = await getTranslations('site')

  return {
    metadataBase: new URL(siteOrigin),
    applicationName: t('name'),
    title: {
      default: t('title'),
      template: `${t('name')} · %s`,
    },
    description: t('description'),
    alternates: {
      canonical: locale === 'en' ? '/' : `/${locale}`,
      languages: { en: '/', zh: '/zh', 'x-default': '/' },
    },
    icons: {
      icon: '/favicon.ico',
    },
    openGraph: {
      type: 'website',
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
      siteName: t('name'),
      title: t('title'),
      description: t('description'),
      images: ['/brand/camlife-og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
      images: ['/brand/camlife-og-image.png'],
    },
  }
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}
