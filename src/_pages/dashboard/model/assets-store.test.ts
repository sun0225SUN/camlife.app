import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AssetItem } from './asset-loader'
import {
  filterAndSortAssets,
  getLocationSort,
  useAssetsStore,
} from './assets-store'
import {
  albumsRoot,
  getAssetFolder,
  getFolderIndex,
  getPeriodCover,
  getPhotoDateRange,
  groupPhotosByMonth,
  groupPhotosByYear,
  libraryRoot,
  photosForLocation,
} from './photo-library'

function makeAsset(overrides: Partial<AssetItem>): AssetItem {
  return {
    id: 'asset-1',
    name: 'DSC_0018.JPG',
    url: 'blob:asset-1',
    thumbUrl: 'blob:asset-1-thumb',
    size: 1024 * 1024,
    fileType: 'JPG',
    width: 3712,
    height: 5568,
    palette: ['#111111'],
    relativePath: 'DSC_0018.JPG',
    lastModified: 1700000000000,
    importedAt: 100,
    rating: 0,
    flag: 'none',
    title: '',
    description: '',
    tags: [],
    exif: {},
    ...overrides,
  }
}

afterEach(() => {
  useAssetsStore.setState({
    assets: [],
    folderPaths: [],
    locations: [libraryRoot],
    locationIndex: 0,
    selectedId: null,
    selectedFolder: null,
    searchQuery: '',
    librarySort: { sortBy: 'imported', sortDir: 'desc' },
    recentSort: { sortBy: 'activity', sortDir: 'desc' },
    sortBy: 'imported',
    sortDir: 'desc',
    layout: 'tiles',
    zoom: 3,
    libraryScale: 'all',
    libraryAspectGrid: false,
    libraryFilterFavorites: false,
  })
  vi.restoreAllMocks()
})

describe('assets store', () => {
  it('hydrates stored photos into the library without duplicating active local previews', () => {
    const store = useAssetsStore.getState
    const local = makeAsset({
      id: 'photo-1',
      url: 'blob:photo-1',
      libraryFolder: 'Featured',
      relativePath: 'Featured/Harbor.jpg',
    })
    const stored = makeAsset({
      id: 'photo-1',
      url: 'https://files.example/Harbor.jpg',
      libraryFolder: 'Featured',
      relativePath: 'Featured/Harbor.jpg',
    })

    store().addAssets([local])
    useAssetsStore.setState({ folderPaths: ['2019', '2024/06'] })
    store().hydrateDatabaseAssets([stored], ['Featured'])

    expect(store().assets).toEqual([local])
    expect(store().folderPaths).toContain('Featured')
    expect(store().folderPaths).not.toContain('2019')
    expect(store().folderPaths).not.toContain('2024/06')
  })

  it('selects a folder without navigating and clears it on photo selection or navigation', () => {
    const store = useAssetsStore.getState
    store().navigate(albumsRoot)
    store().addAssets([makeAsset({ id: 'a' })])
    store().selectAsset('a')
    store().selectFolder('Trip')
    expect(store().selectedId).toBeNull()
    expect(store().selectedFolder).toBe('Trip')
    expect(store().locations[store().locationIndex]).toEqual(albumsRoot)
    store().selectAsset('a')
    expect(store().selectedFolder).toBeNull()
    store().selectFolder('Trip')
    store().navigate({ kind: 'folder', path: 'Trip' })
    expect(store().selectedFolder).toBeNull()
  })

  it('uses the selected image as the cover only in its own period', () => {
    const selected = makeAsset({ id: 'a', flag: 'reject' })
    const favorite = makeAsset({ id: 'b', flag: 'pick' })
    expect(getPeriodCover([favorite, selected], 'a')).toBe(selected)
    expect(getPeriodCover([favorite, selected], 'other')).toBe(favorite)
    expect(getPeriodCover([])).toBeUndefined()
  })

  it('respects manual selection and deselection during import', () => {
    const store = useAssetsStore.getState
    store().addAssets([makeAsset({ id: 'a' })])
    store().selectAsset('a')
    store().addAssets([makeAsset({ id: 'b' })])
    expect(store().selectedId).toBe('a')
    store().selectAsset(null)
    store().addAssets([makeAsset({ id: 'c' })])
    expect(store().selectedId).toBeNull()
  })

  it('keeps completed photos in place as a new import fills in', () => {
    const store = useAssetsStore.getState
    store().addAssets([makeAsset({ id: 'old' })])
    store().addAssets([makeAsset({ id: 'first', importedAt: 200 })], '', 0)
    store().addAssets([makeAsset({ id: 'second', importedAt: 200 })], '', 1)
    const sorted = filterAndSortAssets(store().assets, store())
    expect(sorted.map((item) => item.id)).toEqual(['first', 'second', 'old'])
  })

  it('orders Recents by imports, edits and views across nested albums', () => {
    const store = useAssetsStore.getState
    const now = vi.spyOn(Date, 'now').mockReturnValue(200)
    store().addAssets(
      Array.from({ length: 60 }, (_, i) =>
        makeAsset({
          id: String(i),
          importedAt: i,
          relativePath: `Trip/${i}.jpg`,
        }),
      ),
    )
    const photos = () =>
      filterAndSortAssets(
        photosForLocation(
          store().assets,
          store().locations[store().locationIndex],
          false,
        ),
        { searchQuery: '', ...getLocationSort(store()) },
      ).map((item) => item.id)
    expect(photos()).toHaveLength(60)
    store().navigate(albumsRoot)
    expect(photos()).toEqual([])
    store().navigate({ kind: 'folder', path: 'Trip' })
    expect(photos()).toHaveLength(60)
    store().selectAsset('1')
    store().setFlag('1', 'pick')
    now.mockReturnValue(250)
    store().setDescription('2', 'Sunset')
    now.mockReturnValue(300)
    store().selectAsset('3', true)
    store().navigate({ kind: 'favorites' })
    expect(photos()).toEqual(['1'])
    store().navigate({ kind: 'recent' })
    expect(photos()).toHaveLength(60)
    expect(photos().slice(0, 4)).toEqual(['3', '2', '1', '59'])
    store().selectAsset('5')
    expect(photos()[0]).toBe('3')
    store().setSortDir('asc')
    expect(photos()[0]).toBe('0')
    store().stepHistory(-1)
    expect(photos()).toEqual(['1'])
    store().stepHistory(1)
    expect(photos()[0]).toBe('0')
  })

  it('groups collections by capture month with a file date fallback', () => {
    const file = makeAsset({ lastModified: Date.UTC(2025, 2, 1) })
    const taken = makeAsset({ exif: { dateTaken: '2025-04-21 18:15' } })
    expect(groupPhotosByMonth([file, taken])).toEqual([
      ['2025-04', [taken]],
      ['2025-03', [file]],
    ])
  })

  it('chooses a single cover for each month and year', () => {
    const photo = (
      id: string,
      dateTaken: string,
      overrides: Partial<AssetItem> = {},
    ) => makeAsset({ id, exif: { dateTaken }, ...overrides })
    const picked = photo('picked', '2024-01-01', { flag: 'pick' })
    const rated = photo('rated', '2024-01-02', { rating: 5 })
    const sameDay = photo('same', '2024-01-02', { rating: 4 })
    const other = photo('other', '2024-01-03')
    const summer = photo('summer', '2024-07-01')
    const rejected = photo('rejected', '2024-03-01', { flag: 'reject' })
    const january = [other, sameDay, picked, rated]
    expect(getPeriodCover(january)).toBe(picked)
    expect(getPeriodCover([other, rated, sameDay])).toBe(rated)
    expect(getPeriodCover([...january, rejected, summer])).toBe(picked)
    expect(getPeriodCover([rejected])).toBe(rejected)
  })

  it('orders library dates by capture or fallback date without changing album sorting', () => {
    const store = useAssetsStore.getState
    store().setSortBy('dateTaken')
    const file = makeAsset({ lastModified: Date.UTC(2025, 0, 2) })
    const photo = makeAsset({ exif: { dateTaken: '2024-12-31' } })
    const options = getLocationSort(store())
    expect(options.sortBy).toBe('dateTaken')
    expect(
      filterAndSortAssets([photo, file], { ...options, searchQuery: '' }),
    ).toEqual([file, photo])
    store().navigate(albumsRoot)
    expect(getLocationSort(store()).sortBy).toBe('imported')
  })

  it('groups library photos by year and computes date range', () => {
    const earlier = makeAsset({
      id: 'earlier',
      exif: { dateTaken: '2024-09-19 08:30:00' },
    })
    const later = makeAsset({
      id: 'later',
      exif: { dateTaken: '2025-05-17 19:45:00' },
    })

    expect(groupPhotosByYear([earlier, later])).toEqual([
      ['2025', [later]],
      ['2024', [earlier]],
    ])
    expect(getPhotoDateRange([])).toBeNull()
    const range = getPhotoDateRange([later, earlier])
    expect(range?.start.toISOString()).toBe('2024-09-19T08:30:00.000Z')
    expect(range?.end.toISOString()).toBe('2025-05-17T19:45:00.000Z')
  })

  it('toggles library aspect grid, scale, and favorites filter', () => {
    const store = useAssetsStore.getState
    expect(store().libraryScale).toBe('all')
    expect(store().libraryAspectGrid).toBe(false)
    expect(store().libraryFilterFavorites).toBe(false)

    store().setLibraryScale('years')
    store().toggleLibraryAspectGrid()
    store().setLibraryFilterFavorites(true)

    expect(store().libraryScale).toBe('years')
    expect(store().libraryAspectGrid).toBe(true)
    expect(store().libraryFilterFavorites).toBe(true)
  })

  it('sorts by photo metadata and can preserve the input order', () => {
    const b = makeAsset({
      id: 'b',
      name: 'Photo 10.jpg',
      fileType: 'JPG',
      lastModified: 10,
      tags: ['Travel'],
    })
    const a = makeAsset({
      id: 'a',
      name: 'Photo 2.png',
      fileType: 'PNG',
      lastModified: 20,
      tags: ['Architecture'],
    })
    const untagged = makeAsset({
      id: 'c',
      name: 'Photo 12.webp',
      fileType: 'WEBP',
      lastModified: 1,
    })
    const items = [b, a, untagged]
    const sort = (
      sortBy: Parameters<typeof filterAndSortAssets>[1]['sortBy'],
      sortDir: 'asc' | 'desc' = 'asc',
    ) =>
      filterAndSortAssets(items, { searchQuery: '', sortBy, sortDir }).map(
        (item) => item.id,
      )

    expect(sort('none', 'desc')).toEqual(['b', 'a', 'c'])
    expect(sort('name')).toEqual(['a', 'b', 'c'])
    expect(sort('type', 'desc')).toEqual(['c', 'a', 'b'])
    expect(sort('modified')).toEqual(['c', 'b', 'a'])
    expect(sort('tags')).toEqual(['a', 'b', 'c'])
    expect(sort('tags', 'desc')).toEqual(['b', 'a', 'c'])
  })
  it('keeps imported hierarchy and the original source when organizing a photo', () => {
    const store = useAssetsStore.getState
    expect(store().createFolder('', 'Projects')).toBeNull()
    store().addAssets(
      [
        makeAsset({
          id: 'a',
          name: 'River.jpg',
          relativePath: 'Field/Day 1/River.jpg',
        }),
        makeAsset({ id: 'b', name: 'River.jpg', relativePath: 'River.jpg' }),
      ],
      'Projects',
    )
    const { children } = getFolderIndex(store().assets, store().folderPaths)
    expect(children.get('Projects')).toEqual([
      { name: 'Field', path: 'Projects/Field', count: 1 },
    ])
    expect(store().moveAsset('a', 'Projects')).toBe('name-exists')
    expect(store().createFolder('Projects', 'Field')).toBe('name-exists')
    expect(store().renameAsset('a', 'Bad/Name')).toBe('invalid-name')
    expect(store().renameAsset('a', 'River trail.jpg')).toBeNull()
    expect(store().moveAsset('a', 'Projects')).toBeNull()
    const photo = store().assets.find((asset) => asset.id === 'a')
    expect(photo).toMatchObject({
      libraryFolder: 'Projects',
      name: 'River trail.jpg',
      relativePath: 'Field/Day 1/River.jpg',
    })
    const updated = getFolderIndex(store().assets, store().folderPaths)
    expect(updated.folders.get('Projects/Field/Day 1')?.count).toBe(0)
    expect(store().moveAsset('a', '')).toBeNull()
    const [moved] = store().assets
    expect(moved && getAssetFolder(moved)).toBe('')
  })

  it('goes back and forward and replaces stale history when opening a new location', () => {
    const store = useAssetsStore.getState
    store().navigate({ kind: 'folder', path: 'Field' })
    store().navigate({ kind: 'folder', path: 'Field/Day 1' })
    store().setSearchQuery('river')
    store().stepHistory(-1)
    expect(store().locations[store().locationIndex]).toEqual({
      kind: 'folder',
      path: 'Field',
    })
    expect(store().searchQuery).toBe('')
    store().stepHistory(1)
    expect(store().locations[store().locationIndex]).toEqual({
      kind: 'folder',
      path: 'Field/Day 1',
    })
    store().stepHistory(-1)
    store().navigate({ kind: 'favorites' })
    store().stepHistory(1)
    expect(store().locations).toEqual([
      libraryRoot,
      { kind: 'folder', path: 'Field' },
      { kind: 'favorites' },
    ])
    expect(store().locationIndex).toBe(2)
  })
  it('adds assets without selecting and updates rating, flag, and tags', () => {
    const a = makeAsset({ id: 'a', name: 'DSC_0018.JPG' })
    const b = makeAsset({ id: 'b', name: 'DSC_0023.JPG' })

    useAssetsStore.getState().addAssets([a, b])
    expect(useAssetsStore.getState().selectedId).toBeNull()

    useAssetsStore.getState().setRating('a', 4)
    expect(useAssetsStore.getState().assets[0]?.rating).toBe(4)
    useAssetsStore.getState().setRating('a', 4)
    expect(useAssetsStore.getState().assets[0]?.rating).toBe(0)

    useAssetsStore.getState().setFlag('a', 'pick')
    expect(useAssetsStore.getState().assets[0]?.flag).toBe('pick')

    useAssetsStore.getState().addTag('a', 'Yunnan')
    useAssetsStore.getState().addTag('a', 'Yunnan')
    expect(useAssetsStore.getState().assets[0]?.tags).toEqual(['Yunnan'])
    useAssetsStore.getState().removeTag('a', 'Yunnan')
    expect(useAssetsStore.getState().assets[0]?.tags).toEqual([])

    useAssetsStore.getState().selectAsset('b')
    expect(useAssetsStore.getState().selectedId).toBe('b')
    useAssetsStore.getState().selectAsset(null)
    expect(useAssetsStore.getState().selectedId).toBeNull()

    useAssetsStore.getState().navigate({ kind: 'map' })
    useAssetsStore.getState().setLayout('waterfall')
    const { locations, locationIndex } = useAssetsStore.getState()
    expect(locations[locationIndex]).toEqual(libraryRoot)
    expect(useAssetsStore.getState().layout).toBe('waterfall')
  })

  it('revokes object URL and updates selection when removing an asset', () => {
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {})
    const a = makeAsset({ id: 'a', url: 'blob:a' })
    const b = makeAsset({ id: 'b', url: 'blob:b' })

    useAssetsStore.getState().addAssets([a, b])
    useAssetsStore.getState().selectAsset('a')
    useAssetsStore.getState().removeAsset('a')

    expect(revokeSpy).toHaveBeenCalledWith('blob:a')
    expect(useAssetsStore.getState().assets.map((item) => item.id)).toEqual([
      'b',
    ])
    expect(useAssetsStore.getState().selectedId).toBe('b')
  })

  it('filters by metadata/tags and sorts by name or size', () => {
    const a = makeAsset({
      id: 'a',
      name: 'B_photo.JPG',
      size: 500,
      tags: ['dali'],
      exif: { camera: 'NIKON Z fc' },
    })
    const b = makeAsset({
      id: 'b',
      name: 'A_photo.JPG',
      size: 2000,
      tags: ['tokyo'],
    })

    expect(
      filterAndSortAssets([a, b], {
        searchQuery: 'nikon',
        sortBy: 'name',
        sortDir: 'asc',
      }).map((item) => item.id),
    ).toEqual(['a'])

    expect(
      filterAndSortAssets([a, b], {
        searchQuery: '',
        sortBy: 'size',
        sortDir: 'desc',
      }).map((item) => item.id),
    ).toEqual(['b', 'a'])
  })
})
