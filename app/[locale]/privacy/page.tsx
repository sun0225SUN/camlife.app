import { getLocale, getTranslations } from 'next-intl/server'
import { LegalPage } from '@/_pages/legal'
import { pageMetadata } from '@/shared/seo'

export async function generateMetadata() {
  const t = await getTranslations('legal')
  const locale = await getLocale()
  return pageMetadata({
    locale,
    path: '/privacy',
    title: t('privacy.title'),
    description:
      locale === 'zh'
        ? '了解 Camlife 如何处理账号信息、会话数据、语言偏好与网站访问分析。'
        : 'Learn how Camlife handles account information, sessions, language preferences, and site analytics.',
  })
}

export default function Page() {
  return <LegalPage document='privacy' />
}
