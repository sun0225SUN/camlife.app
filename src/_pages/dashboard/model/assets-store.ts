'use client'

import { create } from 'zustand'
import type { AssetFlag, AssetItem } from './asset-loader'
import {
  folderPath,
  getAssetFolder,
  isInFolder,
  isValidEntryName,
  type LibraryLocation,
  libraryRoot,
  sameLibraryLocation,
} from './photo-library'

export type AssetSortKey =
  | 'none'
  | 'name'
  | 'type'
  | 'imported'
  | 'activity'
  | 'viewed'
  | 'modified'
  | 'dateTaken'
  | 'size'
  | 'tags'
export type AssetSortDirection = 'asc' | 'desc'
export type AssetLayoutMode =
  | 'grid'
  | 'list'
  | 'columns'
  | 'filmstrip'
  | 'tiles'
  | 'justified'
  | 'waterfall'
export type LibraryEditResult =
  | 'invalid-name'
  | 'name-exists'
  | 'missing-item'
  | null

interface AssetsState {
  assets: AssetItem[]
  folderPaths: string[]
  locations: LibraryLocation[]
  locationIndex: number
  selectedId: string | null
  searchQuery: string
  sortBy: AssetSortKey
  sortDir: AssetSortDirection
  recentSort: { sortBy: AssetSortKey; sortDir: AssetSortDirection }
  layout: AssetLayoutMode
  zoom: number
  addAssets: (incoming: AssetItem[], destination?: string) => void
  createFolder: (parent: string, name: string) => LibraryEditResult
  renameAsset: (id: string, name: string) => LibraryEditResult
  moveAsset: (id: string, destination: string) => LibraryEditResult
  navigate: (location: LibraryLocation) => void
  stepHistory: (step: -1 | 1) => void
  removeAsset: (id: string) => void
  selectAsset: (id: string | null, preview?: boolean) => void
  setRating: (id: string, rating: number) => void
  setFlag: (id: string, flag: AssetFlag) => void
  setDescription: (id: string, description: string) => void
  addTag: (id: string, tag: string) => void
  removeTag: (id: string, tag: string) => void
  setSearchQuery: (query: string) => void
  setSortBy: (sortBy: AssetSortKey) => void
  setSortDir: (direction: AssetSortDirection) => void
  setLayout: (layout: AssetLayoutMode) => void
  setZoom: (zoom: number) => void
}

export function filterAndSortAssets(
  assets: readonly AssetItem[],
  options: {
    searchQuery: string
    sortBy: AssetSortKey
    sortDir: AssetSortDirection
  },
): AssetItem[] {
  const query = options.searchQuery.trim().toLowerCase()
  const filtered = query
    ? assets.filter((item) => {
        const haystack = [
          item.name,
          item.folder ?? '',
          getAssetFolder(item),
          item.description,
          item.exif.camera ?? '',
          item.exif.lens ?? '',
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
    : [...assets]

  if (options.sortBy === 'none') return filtered

  const factor = options.sortDir === 'asc' ? 1 : -1

  filtered.sort((a, b) => {
    switch (options.sortBy) {
      case 'name':
        return (
          a.name.localeCompare(b.name, undefined, {
            numeric: true,
            sensitivity: 'base',
          }) * factor
        )
      case 'type':
        return a.fileType.localeCompare(b.fileType) * factor
      case 'viewed':
        return ((a.viewedAt ?? 0) - (b.viewedAt ?? 0)) * factor
      case 'activity':
        return (
          ((a.lastActivityAt ?? a.importedAt) -
            (b.lastActivityAt ?? b.importedAt)) *
          factor
        )
      case 'modified':
        return (a.lastModified - b.lastModified) * factor
      case 'tags': {
        if (!a.tags.length || !b.tags.length)
          return Number(!a.tags.length) - Number(!b.tags.length)
        const aTags = a.tags.join(' ')
        const bTags = b.tags.join(' ')
        return (
          aTags.localeCompare(bTags, undefined, { sensitivity: 'base' }) *
          factor
        )
      }
      case 'size':
        return (a.size - b.size) * factor
      case 'dateTaken': {
        const aDate = a.exif.dateTaken ?? ''
        const bDate = b.exif.dateTaken ?? ''
        if (aDate === bDate) return (a.importedAt - b.importedAt) * factor
        return aDate.localeCompare(bDate) * factor
      }
      default:
        return (a.importedAt - b.importedAt) * factor
    }
  })

  return filtered
}

export function getLocationSort(state: AssetsState) {
  return state.locations[state.locationIndex]?.kind === 'recent'
    ? state.recentSort
    : { sortBy: state.sortBy, sortDir: state.sortDir }
}

function changeSort(
  state: AssetsState,
  change: Partial<Pick<AssetsState, 'sortBy' | 'sortDir'>>,
) {
  return state.locations[state.locationIndex]?.kind === 'recent'
    ? { recentSort: { ...state.recentSort, ...change } }
    : change
}

function recordActivity(
  item: AssetItem,
  changes: Partial<AssetItem> = {},
): AssetItem {
  return { ...item, ...changes, lastActivityAt: Date.now() }
}

function nameExists(
  state: Pick<AssetsState, 'assets' | 'folderPaths'>,
  parent: string,
  name: string,
) {
  const path = folderPath(parent, name)
  return (
    state.folderPaths.some((item) => isInFolder(item, path)) ||
    state.assets.some(
      (item) => getAssetFolder(item) === parent && item.name === name,
    )
  )
}

export const useAssetsStore = create<AssetsState>((set, get) => ({
  assets: [],
  folderPaths: [],
  locations: [libraryRoot],
  locationIndex: 0,
  selectedId: null,
  searchQuery: '',
  sortBy: 'imported',
  sortDir: 'desc',
  recentSort: { sortBy: 'activity', sortDir: 'desc' },
  layout: 'tiles',
  zoom: 3,

  addAssets: (incoming, destination = '') =>
    set((state) => {
      if (incoming.length === 0) return state
      const imported = destination
        ? incoming.map((item) => {
            const source = getAssetFolder(item)
            return {
              ...item,
              libraryFolder: source
                ? folderPath(destination, source)
                : destination,
            }
          })
        : incoming
      return {
        assets: [...imported, ...state.assets],
        folderPaths: [
          ...new Set([
            ...state.folderPaths,
            ...imported.map(getAssetFolder).filter(Boolean),
          ]),
        ],
        selectedId: state.selectedId ?? incoming[0]?.id ?? null,
      }
    }),

  createFolder: (parent, rawName) => {
    const name = rawName.trim()
    if (!isValidEntryName(name)) return 'invalid-name'
    const state = get()
    if (nameExists(state, parent, name)) return 'name-exists'
    set({ folderPaths: [...state.folderPaths, folderPath(parent, name)] })
    return null
  },

  renameAsset: (id, rawName) => {
    const name = rawName.trim()
    if (!isValidEntryName(name)) return 'invalid-name'
    const state = get()
    const { assets } = state
    const asset = assets.find((item) => item.id === id)
    if (!asset) return 'missing-item'
    if (asset.name === name) return null
    if (nameExists(state, getAssetFolder(asset), name)) return 'name-exists'
    set({
      assets: assets.map((item) =>
        item.id === id ? recordActivity(item, { name }) : item,
      ),
    })
    return null
  },

  moveAsset: (id, destination) => {
    const state = get()
    const { assets } = state
    const asset = assets.find((item) => item.id === id)
    if (!asset) return 'missing-item'
    if (getAssetFolder(asset) === destination) return null
    if (nameExists(state, destination, asset.name)) return 'name-exists'
    set({
      assets: assets.map((item) =>
        item.id === id
          ? recordActivity(item, { libraryFolder: destination })
          : item,
      ),
    })
    return null
  },

  navigate: (location) =>
    set((state) => {
      const current = state.locations[state.locationIndex] ?? libraryRoot
      if (sameLibraryLocation(current, location)) return { searchQuery: '' }
      return {
        locations: [
          ...state.locations.slice(0, state.locationIndex + 1),
          location,
        ],
        locationIndex: state.locationIndex + 1,
        selectedId: null,
        searchQuery: '',
      }
    }),

  stepHistory: (step) =>
    set((state) => {
      const locationIndex = state.locationIndex + step
      if (!state.locations[locationIndex]) return state
      return { locationIndex, selectedId: null, searchQuery: '' }
    }),

  removeAsset: (id) =>
    set((state) => {
      const target = state.assets.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.url)
        if (target.thumbUrl !== target.url) {
          URL.revokeObjectURL(target.thumbUrl)
        }
      }
      const nextAssets = state.assets.filter((item) => item.id !== id)
      let nextSelected = state.selectedId
      if (state.selectedId === id) {
        const removedIndex = state.assets.findIndex((item) => item.id === id)
        nextSelected =
          nextAssets[removedIndex]?.id ??
          nextAssets[removedIndex - 1]?.id ??
          null
      }
      return {
        assets: nextAssets,
        selectedId: nextSelected,
      }
    }),

  selectAsset: (selectedId, preview = false) =>
    set((state) => {
      // Keep Recents stable during keyboard navigation and the first click of a double-click.
      if (
        !selectedId ||
        (!preview && state.locations[state.locationIndex]?.kind === 'recent')
      )
        return { selectedId }
      return {
        selectedId,
        assets: state.assets.map((item) =>
          item.id === selectedId
            ? recordActivity(item, { viewedAt: Date.now() })
            : item,
        ),
      }
    }),

  setRating: (id, rating) =>
    set((state) => ({
      assets: state.assets.map((item) =>
        item.id === id
          ? recordActivity(item, {
              rating: item.rating === rating ? 0 : rating,
            })
          : item,
      ),
    })),

  setFlag: (id, flag) =>
    set((state) => ({
      assets: state.assets.map((item) =>
        item.id === id
          ? recordActivity(item, { flag: item.flag === flag ? 'none' : flag })
          : item,
      ),
    })),

  setDescription: (id, description) =>
    set((state) => ({
      assets: state.assets.map((item) =>
        item.id === id ? recordActivity(item, { description }) : item,
      ),
    })),

  addTag: (id, rawTag) =>
    set((state) => {
      const tag = rawTag.trim()
      if (!tag) return state
      return {
        assets: state.assets.map((item) =>
          item.id === id && !item.tags.includes(tag)
            ? recordActivity(item, { tags: [...item.tags, tag] })
            : item,
        ),
      }
    }),

  removeTag: (id, tag) =>
    set((state) => ({
      assets: state.assets.map((item) =>
        item.id === id
          ? recordActivity(item, { tags: item.tags.filter((t) => t !== tag) })
          : item,
      ),
    })),

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSortBy: (sortBy) => set((state) => changeSort(state, { sortBy })),
  setSortDir: (sortDir) => set((state) => changeSort(state, { sortDir })),
  setLayout: (layout) => {
    const state = get()
    if (state.locations[state.locationIndex]?.kind === 'map')
      state.navigate(libraryRoot)
    set({ layout })
  },
  setZoom: (zoom) => set({ zoom: Math.max(1, Math.min(5, zoom)) }),
}))
