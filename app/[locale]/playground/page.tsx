export { PlaygroundPage as default } from '@/_pages/playground'

import { getLocale } from 'next-intl/server'
import { pageMetadata } from '@/shared/seo'
import { seoContent } from '@/shared/seo-content'

export async function generateMetadata() {
  const locale = (await getLocale()) as 'en' | 'zh'
  const [title, description] = seoContent.playground[locale]
  return pageMetadata({ locale, path: '/playground', title, description })
}
