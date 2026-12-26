'use client'

import { create } from 'zustand'

export type GalleryLayout = 'feed' | 'waterfall' | 'grid'

export const useGalleryLayout = create<{
  layout: GalleryLayout
  setLayout: (layout: GalleryLayout) => void
}>((set) => ({
  layout: 'feed',
  setLayout: (layout) => set({ layout }),
}))
