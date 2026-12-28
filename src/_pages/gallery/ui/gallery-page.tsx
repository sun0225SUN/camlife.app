'use client'

import { useEffect } from 'react'
import type { SocialProviderName } from '@/shared/auth/providers'
import { useCatalogPhotos, useGalleryCatalog } from '../model/catalog'
import type { GalleryCatalog } from '../model/photos'
import { GalleryChrome } from './gallery-chrome'
import { GalleryView } from './gallery-view'

export function GalleryPage({
  catalog,
  providers,
}: {
  catalog: GalleryCatalog
  providers: SocialProviderName[]
}) {
  const status = useGalleryCatalog((state) => state.status)
  const load = useGalleryCatalog((state) => state.load)
  const setOrigin = useGalleryCatalog((state) => state.setOrigin)
  const photos = useCatalogPhotos(catalog)

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (catalog !== 'nearby' && catalog !== 'faraway') return
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition((position) => {
      setOrigin({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      })
    })
  }, [catalog, setOrigin])

  return (
    <div className='bg-background flex min-h-svh w-full flex-col items-center'>
      <GalleryChrome providers={providers} />
      <GalleryView photos={photos} status={status} />
    </div>
  )
}
