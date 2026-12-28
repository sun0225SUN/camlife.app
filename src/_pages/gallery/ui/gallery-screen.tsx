import { enabledSocialProviders } from '@/shared/auth/index.server'
import type { GalleryCatalog } from '../model/photos'
import { GalleryPage } from './gallery-page'

export function GalleryScreen({ catalog }: { catalog: GalleryCatalog }) {
  return <GalleryPage catalog={catalog} providers={enabledSocialProviders} />
}
