import { getLocale, getTranslations } from 'next-intl/server'
import { LegalPage } from '@/_pages/legal'
import { pageMetadata } from '@/shared/seo'

export async function generateMetadata() {
  const t = await getTranslations('legal')
  const locale = await getLocale()
  return pageMetadata({
    locale,
    path: '/terms',
    title: t('terms.title'),
    description:
      locale === 'zh'
        ? '阅读使用 Camlife 账号、摄影图库与相关服务时适用的服务条款。'
        : 'Read the terms that apply when you use a Camlife account, photo library, and related services.',
  })
}

export default function Page() {
  return <LegalPage document='terms' />
}
