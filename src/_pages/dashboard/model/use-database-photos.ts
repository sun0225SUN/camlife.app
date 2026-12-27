'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useTRPC } from '@/_app/trpc/client'
import { useAssetsStore } from './assets-store'
import { databasePhotoToAsset } from './database-photo'

export function useDatabasePhotos() {
  const trpc = useTRPC()
  const query = useQuery(trpc.photos.list.queryOptions())
  const categoriesQuery = useQuery(trpc.photos.categories.list.queryOptions())
  const hydrate = useAssetsStore((state) => state.hydrateDatabaseAssets)
  const databaseAssets = useMemo(
    () => query.data?.map(databasePhotoToAsset) ?? [],
    [query.data],
  )

  useEffect(() => {
    if (query.data && categoriesQuery.data) {
      hydrate(
        databaseAssets,
        categoriesQuery.data.map((category) => category.name),
      )
    }
  }, [categoriesQuery.data, databaseAssets, hydrate, query.data])

  return { photos: query, categories: categoriesQuery }
}
