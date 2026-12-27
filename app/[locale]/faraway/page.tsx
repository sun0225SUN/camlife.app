import { getLocale } from 'next-intl/server'
import { GalleryPage } from '@/_pages/gallery'
import { pageMetadata } from '@/shared/seo'
import { seoContent } from '@/shared/seo-content'

export async function generateMetadata() {
  const locale = (await getLocale()) as 'en' | 'zh'
  const [title, description] = seoContent.faraway[locale]
  return pageMetadata({ locale, path: '/faraway', title, description })
}

export default function Page() {
  return <GalleryPage catalog='faraway' />
}
