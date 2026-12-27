import { getLocale } from 'next-intl/server'
import { ExplorePage } from '@/_pages/gallery'
import { pageMetadata } from '@/shared/seo'
import { seoContent } from '@/shared/seo-content'

export async function generateMetadata() {
  const locale = (await getLocale()) as 'en' | 'zh'
  const [title, description] = seoContent.explore[locale]
  return pageMetadata({ locale, path: '/explore', title, description })
}

export default function Page() {
  return <ExplorePage />
}
