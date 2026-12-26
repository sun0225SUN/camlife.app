'use client'

import { create } from 'zustand'
import {
  type GalleryCatalog,
  type PhotoOrigin,
  type PublicPhoto,
  photosForCatalog,
  shuffleIds,
} from './photos'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface GalleryState {
  status: LoadStatus
  photos: PublicPhoto[]
  origin: PhotoOrigin | null
  shuffleOrder: string[]
  load: () => Promise<void>
  setOrigin: (origin: PhotoOrigin | null) => void
}

async function loadPublishedPhotos() {
  const response = await fetch('/api/gallery/photos')
  if (!response.ok) throw new Error('Could not load photos')
  return (await response.json()) as PublicPhoto[]
}

export const useGalleryCatalog = create<GalleryState>((set, get) => ({
  status: 'idle',
  photos: [],
  origin: null,
  shuffleOrder: [],
  setOrigin: (origin) => set({ origin }),
  load: async () => {
    if (get().status !== 'idle') return
    set({ status: 'loading' })
    try {
      const photos = await loadPublishedPhotos()
      set({
        photos,
        shuffleOrder: shuffleIds(photos.map((photo) => photo.id)),
        status: 'ready',
      })
    } catch {
      set({ status: 'error' })
    }
  },
}))

export function useCatalogPhotos(catalog: GalleryCatalog) {
  const photos = useGalleryCatalog((state) => state.photos)
  const origin = useGalleryCatalog((state) => state.origin)
  const shuffleOrder = useGalleryCatalog((state) => state.shuffleOrder)
  return photosForCatalog(photos, catalog, { origin, shuffleOrder })
}
