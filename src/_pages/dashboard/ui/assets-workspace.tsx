'use client'

import { ScrollArea } from '@base-ui/react/scroll-area'
import { Download, FolderInput, FolderOpen, Upload } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useFormatter, useTranslations } from 'next-intl'
import {
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import './library-transition.css'
import { useTRPCClient } from '@/_app/trpc/client'
import { cn } from '@/shared/lib/cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { frostedHover, frostedPill, frostedToolbar } from '@/shared/ui/frosted'
import { Skeleton } from '@/shared/ui/skeleton'
import { toast } from '@/shared/ui/toast'
import { readDroppedFiles } from '../model/asset-drop'
import { type AssetItem, loadLocalAssets } from '../model/asset-loader'
import {
  filterAndSortAssets,
  getLocationSort,
  type LibraryScale,
  useAssetsStore,
} from '../model/assets-store'
import {
  getAssetDate,
  getFolderIndex,
  getFolderTrail,
  getPhotoDateRange,
  groupPhotosByMonth,
  isInFolder,
  type LibraryLocation,
  libraryRoot,
  photosForLocation,
} from '../model/photo-library'
import { publishPhoto } from '../model/publish-photo'
import { useDatabasePhotos } from '../model/use-database-photos'
import { AssetInspector } from './asset-inspector'
import { AssetsMap } from './assets-map'
import {
  type LibraryEdit,
  LibraryEditDialog,
  PhotoPreview,
} from './library-dialogs'
import { LibraryToolbar } from './library-toolbar'
import { LibraryView } from './library-view'
import { AlbumFolderTiles, PhotoColumns, PhotoList } from './photo-browser'
import { PhotoFilmstrip } from './photo-filmstrip'
import { PhotoGallery } from './photo-gallery'
import { PhotosSidebar, PhotosToolbar } from './photos-toolbar'

const iconSizes: Record<number, string> = {
  1: '[--photo-icon-size:6rem] [--photo-item-size:11.5rem]',
  2: '[--photo-icon-size:5rem] [--photo-item-size:10.5rem]',
  3: '[--photo-icon-size:4.5rem] [--photo-item-size:9.5rem]',
  4: '[--photo-icon-size:3.75rem] [--photo-item-size:8rem]',
  5: '[--photo-icon-size:3rem] [--photo-item-size:6.5rem]',
}
const iconGridClass =
  'grid grid-cols-[repeat(auto-fill,minmax(min(100%,var(--photo-item-size)),1fr))] items-start gap-x-2 gap-y-3 sm:gap-y-4'
const seamlessLibraryColumns: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  2: 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5',
  3: 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7',
  4: 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 xl:grid-cols-9',
  5: 'grid-cols-5 sm:grid-cols-7 lg:grid-cols-9 xl:grid-cols-11',
}
const aspectLibraryColumns: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-3',
  2: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  3: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  4: 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
  5: 'grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8',
}

function LibraryLoadingGrid({
  scale,
  zoom,
  aspectGrid,
}: {
  scale: LibraryScale
  zoom: number
  aspectGrid: boolean
}) {
  if (scale !== 'all') {
    return (
      <div className='mx-auto grid w-full max-w-300 grid-cols-1 gap-8'>
        {['period-a', 'period-b', 'period-c'].map((period) => (
          <Skeleton
            className={cn(
              'w-full rounded-xl',
              scale === 'years' ? 'aspect-3/2' : 'aspect-video',
            )}
            key={period}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'grid',
        aspectGrid
          ? cn(
              'items-stretch gap-x-4 gap-y-6 sm:gap-x-5 sm:gap-y-8',
              aspectLibraryColumns[zoom] ?? aspectLibraryColumns[3],
            )
          : cn(
              'gap-0.5',
              seamlessLibraryColumns[zoom] ?? seamlessLibraryColumns[3],
            ),
      )}
    >
      {[
        'photo-1',
        'photo-2',
        'photo-3',
        'photo-4',
        'photo-5',
        'photo-6',
        'photo-7',
        'photo-8',
        'photo-9',
        'photo-10',
        'photo-11',
        'photo-12',
      ].map((photo, index) => (
        <Skeleton
          className={cn(
            'w-full rounded-none',
            aspectGrid
              ? ['aspect-4/3', 'aspect-square', 'aspect-3/2', 'aspect-3/4'][
                  index % 4
                ]
              : 'aspect-square',
          )}
          key={photo}
        />
      ))}
    </div>
  )
}

function PaneScrollbar({ className }: { className: string }) {
  return (
    <ScrollArea.Scrollbar
      data-scrollbar=''
      className={cn(
        'z-10 mb-1 w-3 px-0.75 opacity-0 transition-opacity hover:opacity-100 data-scrolling:opacity-100',
        className,
      )}
    >
      <ScrollArea.Thumb className='bg-foreground/45 hover:bg-foreground/65 w-full rounded-full' />
    </ScrollArea.Scrollbar>
  )
}

export function AssetsWorkspace() {
  const t = useTranslations('dashboard.assets')
  const format = useFormatter()
  const trpc = useTRPCClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const browser = useRef<HTMLDivElement>(null)
  const panes = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const inspector = useRef<HTMLDivElement>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const header = toolbar.current
    const viewport = panes.current
    if (!header || !viewport) return
    const measure = () => {
      viewport.style.setProperty('--toolbar-height', `${header.offsetHeight}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
  const importingRef = useRef(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [importing, setImporting] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [edit, setEdit] = useState<LibraryEdit | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const libraryTransition = useRef<ViewTransition | null>(null)
  const jumpTo = useRef<string | null>(null)
  const state = useAssetsStore()
  const { photos: databasePhotosQuery, categories: databaseCategoriesQuery } =
    useDatabasePhotos()

  const {
    assets,
    folderPaths,
    searchQuery,
    layout,
    zoom,
    libraryScale,
    libraryAspectGrid,
    libraryFilterFavorites,
  } = state
  const { sortBy, sortDir } = getLocationSort(state)
  const location = state.locations[state.locationIndex] ?? libraryRoot
  const isLibrary = location.kind === 'library'
  const databaseAssetsPending =
    databasePhotosQuery.data?.some(
      (photo) => !assets.some((asset) => asset.id === photo.id),
    ) ?? false
  const isLibraryLoading =
    isLibrary &&
    assets.length === 0 &&
    (databasePhotosQuery.isLoading || databaseAssetsPending)
  const hasLibraryLoadError =
    isLibrary && assets.length === 0 && databasePhotosQuery.isError
  const path = location.kind === 'folder' ? location.path : ''
  const query = searchQuery.trim().toLowerCase()
  const isSearching = query.length > 0
  const activeView = location.kind === 'map' ? 'map' : layout
  const showImportPrompt =
    !databasePhotosQuery.isLoading &&
    !isSearching &&
    !libraryFilterFavorites &&
    !assets.length &&
    (isLibrary || (location.kind === 'folder' && !folderPaths.length))

  const folderIndex = useMemo(
    () => getFolderIndex(assets, folderPaths),
    [assets, folderPaths],
  )
  const currentFolders =
    location.kind === 'folder' ? (folderIndex.children.get(path) ?? []) : []
  const matchingFolders =
    isSearching && location.kind === 'folder'
      ? [...folderIndex.folders.values()].filter(
          (folder) =>
            folder.path !== path &&
            isInFolder(folder.path, path) &&
            folder.path.toLowerCase().includes(query),
        )
      : currentFolders
  const visibleFolders =
    sortBy === 'name'
      ? [...matchingFolders].sort(
          (a, b) =>
            a.name.localeCompare(b.name, undefined, {
              numeric: true,
              sensitivity: 'base',
            }) * (sortDir === 'asc' ? 1 : -1),
        )
      : matchingFolders
  const trail = getFolderTrail(path)
  const currentName =
    location.kind === 'folder'
      ? (trail.at(-1)?.name ?? t('all-albums'))
      : t(location.kind === 'map' ? 'map-title' : location.kind)

  const visibleAssets = useMemo(() => {
    const base = filterAndSortAssets(
      photosForLocation(assets, location, isSearching),
      {
        searchQuery,
        sortBy,
        sortDir,
      },
    )
    return isLibrary && libraryFilterFavorites
      ? base.filter((asset) => asset.flag === 'pick')
      : base
  }, [
    assets,
    location,
    isSearching,
    searchQuery,
    sortBy,
    sortDir,
    isLibrary,
    libraryFilterFavorites,
  ])
  const libraryDateRange = useMemo(
    () => (isLibrary ? getPhotoDateRange(visibleAssets) : null),
    [isLibrary, visibleAssets],
  )
  const collections = useMemo(
    () =>
      location.kind === 'collections' && !isSearching
        ? groupPhotosByMonth(visibleAssets)
        : null,
    [location.kind, isSearching, visibleAssets],
  )

  const orderedAssets = useMemo(
    () => collections?.flatMap(([, items]) => items) ?? visibleAssets,
    [collections, visibleAssets],
  )

  const selectedPhoto = visibleAssets.find(
    (asset) => asset.id === state.selectedId,
  )
  const selectedAsset =
    isLibrary && libraryScale !== 'all' ? undefined : selectedPhoto

  function updateToolbar() {
    toolbar.current?.toggleAttribute(
      'data-scrolled',
      (browser.current?.scrollTop ?? 0) > 32 ||
        (Boolean(selectedAsset) &&
          (inspector.current?.scrollTop ?? 0) > 32 &&
          window.matchMedia('(min-width: 80rem)').matches),
    )
  }

  useLayoutEffect(updateToolbar)

  const preview = assets.find((asset) => asset.id === previewId)
  const showColumns = activeView === 'columns' && !isSearching
  const columns =
    location.kind === 'folder'
      ? [{ name: t('all-albums'), path: '' }, ...trail].map(
          (folder, index) => ({
            ...folder,
            folders:
              folder.path === path
                ? visibleFolders
                : (folderIndex.children.get(folder.path) ?? []),
            activeChild: trail[index]?.path,
          }),
        )
      : [{ name: currentName, path: location.kind, folders: [] }]

  function navigate(nextLocation: LibraryLocation) {
    state.navigate(nextLocation)
    if (browser.current) browser.current.scrollTop = 0
  }

  useLayoutEffect(() => {
    const viewport = browser.current
    const anchor = jumpTo.current
    if (!viewport || !anchor) return
    jumpTo.current = null
    const destination =
      libraryScale === 'all' &&
      (selectedAsset ??
        visibleAssets.find((item) =>
          getAssetDate(item).toISOString().startsWith(anchor),
        ))
    const target = destination
      ? viewport.querySelector<HTMLElement>(
          `[data-asset-id="${CSS.escape(destination.id)}"]`,
        )
      : viewport.querySelector<HTMLElement>(`[data-period^="${anchor}"]`)
    if (!target) return
    target.dataset.timeAnchor = ''
    // A landscape button can sit well below the top of a mixed-aspect row.
    const cell = target.closest('[data-photo-cell]') ?? target
    cell.scrollIntoView({ block: 'start' })
    target.focus({ preventScroll: true })
  }, [libraryScale, selectedAsset, visibleAssets])

  // Run after the date jump so the first visible row is ready to paint even
  // when the destination is far down the timeline.
  useLayoutEffect(() => {
    const viewport = browser.current
    if (!viewport || !isLibrary) return
    const { top, bottom } = viewport.getBoundingClientRect()
    const cells = viewport.querySelectorAll<HTMLElement>(
      libraryScale === 'all' ? '[data-photo-cell]' : '[data-period]',
    )
    for (const cell of cells) {
      const bounds = cell.getBoundingClientRect()
      if (bounds.top >= bottom) break
      if (bounds.bottom <= top) continue
      const image = cell.querySelector('img')
      if (!image) continue
      image.decoding = 'sync'
      image.loading = 'eager'
    }
  }, [isLibrary, libraryScale])

  function handleLibraryScaleChange(
    scale: typeof libraryScale,
    cover?: AssetItem,
  ) {
    if (libraryTransition.current) {
      libraryTransition.current.skipTransition()
      libraryTransition.current = null
      delete document.documentElement.dataset.libraryTransition
    }
    if (scale === libraryScale) return
    const transitionPhoto = cover ?? selectedPhoto
    let date = transitionPhoto && getAssetDate(transitionPhoto).toISOString()
    const viewport = browser.current
    if (!date && viewport && viewport.scrollTop > 0) {
      const top = toolbar.current?.getBoundingClientRect().bottom ?? 0
      const bottom = viewport.getBoundingClientRect().bottom
      const inView = (node: HTMLElement) => {
        const rect = node.getBoundingClientRect()
        return rect.bottom > top && rect.top < bottom
      }
      // A row can straddle two months. Prefer the actual destination while it is visible.
      const anchor = viewport.querySelector<HTMLElement>('[data-time-anchor]')
      const visible =
        anchor && inView(anchor)
          ? anchor
          : Array.from(
              viewport.querySelectorAll<HTMLElement>(
                '[data-period], [data-asset-id]',
              ),
            ).find(inView)
      date = visible?.dataset.period
      if (!date && visible) {
        const asset = visibleAssets.find(
          (item) => item.id === visible.dataset.assetId,
        )
        if (asset) date = getAssetDate(asset).toISOString()
      }
    }
    const update = () => {
      if (date) jumpTo.current = date.slice(0, scale === 'years' ? 4 : 7)
      if (cover && scale === 'months' && selectedPhoto?.id !== cover.id)
        state.selectAsset(null)
      if (cover && scale === 'all') {
        state.setSortBy('dateTaken')
        state.selectAsset(cover.id)
      }
      state.setLibraryScale(scale)
    }

    if (
      !visibleAssets.length ||
      !document.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      update()
      return
    }

    const findCover = () =>
      transitionPhoto
        ? viewport?.querySelector<HTMLImageElement>(
            `[data-photo-id="${CSS.escape(transitionPhoto.id)}"]`,
          )
        : null
    const source = findCover()
    let destination: HTMLImageElement | null | undefined
    if (source) source.style.viewTransitionName = 'library-cover'
    const root = document.documentElement
    root.dataset.libraryTransition = !transitionPhoto
      ? 'tabs'
      : scale === 'months' || (scale === 'years' && libraryScale === 'all')
        ? 'expand'
        : 'collapse'
    const transition = document.startViewTransition(async () => {
      if (libraryTransition.current !== transition) return
      flushSync(update)
      if (!transitionPhoto && viewport) {
        // The layout effect marks only the destination viewport as eager.
        // Keep the old frame until decoding finishes, with a cap for large files.
        const images = viewport.querySelectorAll<HTMLImageElement>(
          'img[data-photo-id][loading="eager"]',
        )
        await Promise.race([
          Promise.allSettled(Array.from(images, (image) => image.decode())),
          new Promise((resolve) => window.setTimeout(resolve, 90)),
        ])
        return
      }
      destination = findCover()
      if (destination) {
        destination.style.viewTransitionName = 'library-cover'
        destination.loading = 'eager'
      }
    })
    libraryTransition.current = transition
    transition.finished.finally(() => {
      if (source) source.style.viewTransitionName = ''
      if (destination) destination.style.viewTransitionName = ''
      if (libraryTransition.current !== transition) return
      libraryTransition.current = null
      delete root.dataset.libraryTransition
    })
  }

  function handleOpenPeriod(cover: AssetItem) {
    handleLibraryScaleChange(libraryScale === 'years' ? 'months' : 'all', cover)
  }

  function openFolder(folder: string) {
    navigate({ kind: 'folder', path: folder })
  }

  function openPreview(asset: AssetItem) {
    state.selectAsset(asset.id, true)
    setPreviewId(asset.id)
  }

  function handleBrowserKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target
    if (!(target instanceof HTMLElement)) return
    if (event.key === 'Escape' && (state.selectedFolder || selectedPhoto)) {
      event.preventDefault()
      state.selectAsset(null)
      return
    }
    const id = target.closest<HTMLElement>('[data-asset-id]')?.dataset.assetId
    const index = orderedAssets.findIndex((asset) => asset.id === id)
    const focused = orderedAssets[index]
    if (!focused) return
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      openPreview(focused)
      return
    }
    const step =
      event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? -1
        : event.key === 'ArrowRight' || event.key === 'ArrowDown'
          ? 1
          : 0
    if (step === 0) return
    event.preventDefault()
    const next =
      orderedAssets[
        (index + step + orderedAssets.length) % orderedAssets.length
      ]
    if (!next) return
    state.selectAsset(next.id)
    event.currentTarget
      .querySelector<HTMLButtonElement>(
        `[data-asset-id="${CSS.escape(next.id)}"]`,
      )
      ?.focus()
  }

  async function runImport(
    getFiles: () => Promise<{
      files: File[]
      paths?: ReadonlyMap<File, string>
    }>,
  ) {
    if (importingRef.current) return
    importingRef.current = true
    setImporting(true)
    const id = toast.add({ type: 'loading', title: t('import-preparing') })
    try {
      const { files, paths } = await getFiles()
      let cloudFailed = 0
      const databaseIds = new Map<File, string>()
      const activeCategory =
        location.kind === 'folder'
          ? databaseCategoriesQuery.data?.find(
              (category) => category.name === location.path,
            )
          : databaseCategoriesQuery.data?.find((category) => category.isDefault)
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue
        try {
          const photo = await publishPhoto(file, trpc, activeCategory?.id)
          databaseIds.set(file, photo.id)
        } catch {
          cloudFailed += 1
        }
      }
      let insertAt = 0
      const { imported, failed } = await loadLocalAssets(
        files,
        paths,
        (processed, total, asset) => {
          if (asset) state.addAssets([asset], path, insertAt++)
          toast.update(id, {
            title: t('import-processing', { processed, total }),
          })
        },
        databaseIds,
        activeCategory?.name,
      )
      if (databaseIds.size) await databasePhotosQuery.refetch()
      const cloudNote = cloudFailed
        ? t('import-cloud-failed', { count: cloudFailed })
        : undefined
      if (failed.length) {
        toast.update(id, {
          type: imported ? 'warning' : 'error',
          title: t('import-skipped', { imported, count: failed.length }),
          description:
            cloudNote ?? t('import-failed-file', { name: failed[0] }),
        })
      } else if (cloudFailed) {
        toast.update(id, {
          type: 'warning',
          title: t('import-cloud-failed', { count: cloudFailed }),
        })
      } else if (imported) {
        toast.update(id, {
          type: 'success',
          title: t('import-complete', { count: imported }),
        })
      } else {
        toast.update(id, { type: 'error', title: t('import-empty') })
      }
    } catch {
      toast.update(id, { type: 'error', title: t('import-error') })
    } finally {
      importingRef.current = false
      setImporting(false)
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (files.length > 0) void runImport(async () => ({ files }))
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setIsDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    const next = event.relatedTarget
    if (!(next instanceof Node) || !event.currentTarget.contains(next))
      setIsDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    setIsDragging(false)
    void runImport(() => readDroppedFiles(event.dataTransfer))
  }

  async function submitEdit(value: string) {
    if (!edit) return null
    if (edit.kind === 'rename') return state.renameAsset(edit.asset.id, value)
    if (edit.kind === 'rename-category') {
      try {
        await trpc.photos.categories.rename.mutate({
          id: edit.category.id,
          name: value.trim(),
        })
        if (
          location.kind === 'folder' &&
          location.path === edit.category.name
        ) {
          state.navigate({ kind: 'folder', path: value.trim() })
        }
        await Promise.all([
          databasePhotosQuery.refetch(),
          databaseCategoriesQuery.refetch(),
        ])
        return null
      } catch (error) {
        if (
          error &&
          typeof error === 'object' &&
          'data' in error &&
          error.data &&
          typeof error.data === 'object' &&
          'code' in error.data &&
          error.data.code === 'CONFLICT'
        ) {
          return 'name-exists'
        }
        return 'request-failed'
      }
    }
    if (edit.kind === 'move') {
      if (edit.asset.databaseCategoryId === undefined)
        return state.moveAsset(edit.asset.id, value)
      const category = value
        ? databaseCategoriesQuery.data?.find((item) => item.name === value)
        : undefined
      if (value && !category) return 'missing-item'
      try {
        await trpc.photos.categories.movePhoto.mutate({
          photoId: edit.asset.id,
          categoryId: category?.id ?? null,
        })
        await Promise.all([
          databasePhotosQuery.refetch(),
          databaseCategoriesQuery.refetch(),
        ])
        return null
      } catch {
        return 'request-failed'
      }
    }

    try {
      await trpc.photos.categories.create.mutate({ name: value.trim() })
      await databaseCategoriesQuery.refetch()
      return null
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'data' in error &&
        error.data &&
        typeof error.data === 'object' &&
        'code' in error.data &&
        error.data.code === 'CONFLICT'
      ) {
        return 'name-exists'
      }
      return 'request-failed'
    }
  }

  const fileProps = {
    assets: visibleAssets,
    selectedId: selectedAsset?.id ?? null,
    onSelect: state.selectAsset,
  }

  return (
    <section
      aria-label={t('title')}
      className='bg-background border-border relative flex h-full min-h-0 flex-1 flex-col overflow-hidden md:rounded-xl md:border'
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        accept='image/*'
        className='hidden'
        multiple
        onChange={handleFileChange}
        ref={fileInput}
        type='file'
      />
      <input
        accept='image/*'
        className='hidden'
        multiple
        onChange={handleFileChange}
        ref={folderInput}
        type='file'
        webkitdirectory=''
      />

      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col lg:flex-row',
          sidebarOpen
            ? '[--panel-duration:320ms] [--panel-ease:cubic-bezier(0.2,0.85,0.25,1)]'
            : '[--panel-duration:240ms] [--panel-ease:cubic-bezier(0.4,0,0.2,1)]',
        )}
      >
        <PhotosSidebar
          categories={databaseCategoriesQuery.data ?? []}
          open={sidebarOpen}
          onCollapse={() => setSidebarOpen(false)}
          current={location}
          onNavigate={navigate}
        />

        <div className='relative flex min-h-0 min-w-0 flex-1 flex-col'>
          {location.kind === 'map' ? (
            <div className='absolute inset-0'>
              <AssetsMap
                assets={visibleAssets}
                onSelectAsset={state.selectAsset}
                selectedId={selectedAsset?.id ?? null}
              />
            </div>
          ) : null}
          <div
            ref={toolbar}
            className={cn(
              'library-toolbar group/toolbar relative z-20 shrink-0',
              location.kind === 'map' && 'pointer-events-none',
            )}
          >
            {location.kind !== 'map' && (
              <div
                aria-hidden='true'
                className={cn(
                  frostedToolbar,
                  'pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-150 group-data-scrolled/toolbar:opacity-100',
                )}
              />
            )}
            {isLibrary ? (
              <LibraryToolbar
                dateRange={libraryDateRange}
                importing={importing}
                onExpand={() => setSidebarOpen(true)}
                onImportFiles={() => fileInput.current?.click()}
                onImportFolder={() => folderInput.current?.click()}
                onScaleChange={handleLibraryScaleChange}
                openPreview={openPreview}
                selectedAsset={selectedAsset}
                setEdit={setEdit}
                sidebarOpen={sidebarOpen}
              />
            ) : (
              <PhotosToolbar
                sidebarOpen={sidebarOpen}
                onExpand={() => setSidebarOpen(true)}
                currentName={currentName}
                folderLocation={location.kind === 'folder'}
                importing={importing}
                onImportFiles={() => fileInput.current?.click()}
                onImportFolder={() => folderInput.current?.click()}
                openFolder={openFolder}
                openPreview={openPreview}
                selectedAsset={selectedAsset}
                setEdit={setEdit}
                trail={trail}
              />
            )}
          </div>

          <div
            ref={panes}
            className={cn(
              'library-content relative flex min-h-0 flex-1 flex-col [--inset:calc(var(--toolbar-height)+2rem)] xl:flex-row',
              location.kind === 'map' ? 'pointer-events-none' : 'pt-8',
            )}
            onClickCapture={(event) => {
              if (
                (!state.selectedId && !state.selectedFolder) ||
                !(event.target instanceof Element)
              )
                return
              if (
                event.target.closest(
                  'aside, button, a, input, figure img, [data-asset-id], [data-scrollbar]',
                )
              )
                return
              state.selectAsset(null)
            }}
          >
            <ScrollArea.Root
              className={cn(
                'relative min-h-0 min-w-0 flex-1 overflow-hidden',
                location.kind !== 'map' && '-mt-(--inset)',
              )}
            >
              <ScrollArea.Viewport
                role='region'
                aria-label={currentName}
                className={cn(
                  'focus-visible:ring-ring size-full overscroll-contain outline-none focus-visible:ring-1 focus-visible:ring-inset',
                  location.kind === 'map'
                    ? 'pointer-events-none overflow-hidden'
                    : 'scroll-pt-(--inset) pt-(--inset)',
                  !isLibrary &&
                    location.kind !== 'map' &&
                    'px-3 pb-3 sm:px-4 sm:pb-4',
                )}
                onScroll={updateToolbar}
                onKeyDown={handleBrowserKey}
                ref={browser}
              >
                <ScrollArea.Content
                  className='grid min-h-full grid-cols-1'
                  style={{ minWidth: 0 }}
                >
                  {location.kind === 'map' ? null : isLibraryLoading ? (
                    <div
                      className={cn(
                        'min-h-full',
                        libraryScale === 'all' && !libraryAspectGrid
                          ? 'px-0 pb-10'
                          : 'px-4 pb-12 sm:px-6',
                      )}
                    >
                      <LibraryLoadingGrid
                        aspectGrid={libraryAspectGrid}
                        scale={libraryScale}
                        zoom={zoom}
                      />
                    </div>
                  ) : hasLibraryLoadError ? (
                    <div
                      className='text-muted-foreground flex min-h-full flex-col items-center justify-center gap-3 px-5 text-center text-sm'
                      role='alert'
                    >
                      <p>{t('load-error')}</p>
                      <Button
                        onClick={() => void databasePhotosQuery.refetch()}
                        size='sm'
                        type='button'
                        variant='outline'
                      >
                        {t('retry')}
                      </Button>
                    </div>
                  ) : !visibleFolders.length &&
                    !visibleAssets.length &&
                    !(showColumns && path) ? (
                    <div className='flex min-h-full flex-col items-center justify-center gap-2 px-5 py-6 text-center'>
                      <div className='text-muted-foreground mb-1 flex size-12 items-center justify-center'>
                        <FolderOpen
                          aria-hidden='true'
                          className='size-10 stroke-[1.25]'
                        />
                      </div>
                      <h3 className='text-sm font-semibold'>
                        {isSearching || libraryFilterFavorites
                          ? t('no-results')
                          : t(
                              showImportPrompt
                                ? 'empty-title'
                                : 'empty-location',
                            )}
                      </h3>
                      {showImportPrompt ? (
                        <>
                          <p className='text-muted-foreground max-w-xs text-xs leading-relaxed'>
                            {t('empty-description')}
                          </p>
                          <Button
                            className={cn('mt-2', frostedPill, frostedHover)}
                            disabled={importing}
                            onClick={() => folderInput.current?.click()}
                            size='default'
                            type='button'
                            variant='ghost'
                          >
                            <FolderInput />
                            {t('import-folder')}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  ) : isLibrary ? (
                    <LibraryView
                      ascending={sortDir === 'asc'}
                      aspectGrid={libraryAspectGrid}
                      assets={visibleAssets}
                      importing={importing}
                      onOpenPeriod={handleOpenPeriod}
                      onSelect={state.selectAsset}
                      scale={libraryScale}
                      selectedId={selectedPhoto?.id ?? null}
                      zoom={zoom}
                    />
                  ) : collections ? (
                    <div className={cn('flex flex-col gap-7', iconSizes[zoom])}>
                      {collections.map(([month, items]) => (
                        <section key={month}>
                          <h3 className='mb-3 text-base font-semibold'>
                            {format.dateTime(
                              new Date(`${month}-01T00:00:00Z`),
                              {
                                year: 'numeric',
                                month: 'long',
                                timeZone: 'UTC',
                              },
                            )}
                          </h3>
                          {layout === 'columns' ? (
                            <PhotoColumns
                              {...fileProps}
                              assets={items}
                              columns={[
                                { name: currentName, path: month, folders: [] },
                              ]}
                              onOpen={openFolder}
                            />
                          ) : layout === 'list' ? (
                            <PhotoList
                              {...fileProps}
                              assets={items}
                              folders={[]}
                              onOpen={openFolder}
                              showPath
                            />
                          ) : layout === 'filmstrip' ? (
                            <PhotoFilmstrip
                              {...fileProps}
                              assets={items}
                              folders={[]}
                              onOpen={openFolder}
                            />
                          ) : (
                            <div
                              className={
                                layout === 'grid' ? iconGridClass : undefined
                              }
                            >
                              <PhotoGallery
                                {...fileProps}
                                items={items}
                                layout={layout}
                                showInspector={Boolean(selectedAsset)}
                                zoom={zoom}
                              />
                            </div>
                          )}
                        </section>
                      ))}
                    </div>
                  ) : showColumns ? (
                    <PhotoColumns
                      {...fileProps}
                      columns={columns}
                      onOpen={openFolder}
                    />
                  ) : layout === 'filmstrip' ? (
                    <PhotoFilmstrip
                      {...fileProps}
                      folders={visibleFolders}
                      onOpen={openFolder}
                    />
                  ) : layout === 'list' ||
                    layout === 'columns' ||
                    isSearching ? (
                    <PhotoList
                      {...fileProps}
                      folders={visibleFolders}
                      onOpen={openFolder}
                      showPath={isSearching || location.kind !== 'folder'}
                    />
                  ) : (
                    <div
                      className={cn(
                        layout === 'grid'
                          ? iconGridClass
                          : 'flex flex-col gap-5',
                        iconSizes[zoom],
                      )}
                    >
                      {visibleFolders.length > 0 ? (
                        layout === 'grid' ? (
                          <AlbumFolderTiles
                            assets={assets}
                            folders={visibleFolders}
                            onOpen={openFolder}
                            onRename={(path) => {
                              const category =
                                databaseCategoriesQuery.data?.find(
                                  (item) => item.name === path,
                                )
                              if (category) {
                                setEdit({ kind: 'rename-category', category })
                              }
                            }}
                            renamablePaths={
                              new Set(
                                (databaseCategoriesQuery.data ?? []).map(
                                  (category) => category.name,
                                ),
                              )
                            }
                          />
                        ) : (
                          <div className={iconGridClass}>
                            <AlbumFolderTiles
                              assets={assets}
                              folders={visibleFolders}
                              onOpen={openFolder}
                              onRename={(path) => {
                                const category =
                                  databaseCategoriesQuery.data?.find(
                                    (item) => item.name === path,
                                  )
                                if (category) {
                                  setEdit({ kind: 'rename-category', category })
                                }
                              }}
                              renamablePaths={
                                new Set(
                                  (databaseCategoriesQuery.data ?? []).map(
                                    (category) => category.name,
                                  ),
                                )
                              }
                            />
                          </div>
                        )
                      ) : null}
                      {visibleAssets.length > 0 ? (
                        <PhotoGallery
                          items={visibleAssets}
                          layout={layout}
                          onSelect={state.selectAsset}
                          selectedId={selectedAsset?.id ?? null}
                          showInspector={Boolean(selectedAsset)}
                          zoom={zoom}
                        />
                      ) : null}
                    </div>
                  )}
                </ScrollArea.Content>
              </ScrollArea.Viewport>
              <PaneScrollbar className='mt-(--inset)' />
              <ScrollArea.Scrollbar
                data-scrollbar=''
                orientation='horizontal'
                className='z-10 h-3 py-0.75 opacity-0 transition-opacity hover:opacity-100 data-scrolling:opacity-100'
              >
                <ScrollArea.Thumb className='bg-foreground/45 h-full rounded-full' />
              </ScrollArea.Scrollbar>
            </ScrollArea.Root>

            {/* A scale change already animates the whole library via View Transition. */}
            <AnimatePresence
              initial={false}
              key={isLibrary ? libraryScale : location.kind}
            >
              {selectedAsset ? (
                <motion.div
                  key='inspector'
                  className={cn(
                    'min-h-0 shrink-0 basis-[calc(44%*var(--reveal))] overflow-hidden xl:basis-[calc(20rem*var(--reveal))]',
                    location.kind !== 'map' && 'xl:-mt-(--inset)',
                  )}
                  initial={{ '--reveal': 0, opacity: 0 }}
                  animate={{ '--reveal': 1, opacity: 1 }}
                  exit={{ '--reveal': 0, opacity: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.24,
                    ease: [0.22, 0.72, 0.22, 1],
                  }}
                >
                  <ScrollArea.Root
                    className={cn(
                      'border-border xl:before:bg-border relative h-full min-h-0 w-full overflow-hidden border-t xl:w-80 xl:border-t-0 xl:before:absolute xl:before:inset-y-0 xl:before:left-0 xl:before:w-px',
                      location.kind === 'map'
                        ? 'bg-background pointer-events-auto'
                        : 'xl:before:top-(--inset)',
                    )}
                  >
                    <ScrollArea.Viewport
                      ref={inspector}
                      aria-label={t('inspector.properties')}
                      className={cn(
                        'size-full overscroll-contain',
                        location.kind !== 'map' &&
                          'xl:scroll-pt-(--inset) xl:py-(--inset)',
                      )}
                      onScroll={updateToolbar}
                    >
                      <ScrollArea.Content style={{ minWidth: 0 }}>
                        <AssetInspector
                          asset={selectedAsset}
                          onAddTag={state.addTag}
                          onRemoveTag={state.removeTag}
                          onSetDescription={state.setDescription}
                          onSetTitle={state.setTitle}
                          onSetFlag={state.setFlag}
                          onSetRating={state.setRating}
                        />
                      </ScrollArea.Content>
                    </ScrollArea.Viewport>
                    <PaneScrollbar
                      className={
                        location.kind === 'map' ? '' : 'xl:mt-(--inset)'
                      }
                    />
                  </ScrollArea.Root>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {isLibrary ? null : (
            <footer
              className={cn(
                'text-muted-foreground flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1 text-xs sm:px-4',
                location.kind === 'map'
                  ? 'pointer-events-none relative z-10 border-transparent bg-transparent [&_a]:pointer-events-auto'
                  : 'border-border border-t',
              )}
            >
              <div className='flex min-w-0 items-center gap-2'>
                <span className='shrink-0 tabular-nums'>
                  {t('item-count', {
                    count:
                      visibleAssets.length +
                      (location.kind !== 'map' ? visibleFolders.length : 0),
                  })}
                </span>
                {selectedAsset ? (
                  <a
                    className={cn(
                      buttonVariants({ size: 'xs', variant: 'ghost' }),
                      'max-w-52 min-w-0',
                    )}
                    download={selectedAsset.name}
                    href={selectedAsset.url}
                    title={t('download')}
                  >
                    <Download aria-hidden='true' />
                    <span className='truncate'>{selectedAsset.name}</span>
                  </a>
                ) : null}
              </div>
              <div className='flex items-center gap-1.5'>
                {location.kind !== 'map' &&
                layout !== 'list' &&
                layout !== 'columns' &&
                layout !== 'filmstrip' &&
                !isSearching &&
                visibleAssets.length ? (
                  <>
                    <label
                      className='text-muted-foreground hidden text-xs sm:inline'
                      htmlFor='photo-zoom'
                    >
                      {t('zoom')}
                    </label>
                    <input
                      aria-label={t('zoom')}
                      className='accent-foreground w-16'
                      id='photo-zoom'
                      max={5}
                      min={1}
                      onChange={(event) =>
                        state.setZoom(6 - event.currentTarget.valueAsNumber)
                      }
                      type='range'
                      value={6 - zoom}
                    />
                  </>
                ) : null}
              </div>
            </footer>
          )}
        </div>
      </div>

      {isDragging ? (
        <div className='bg-background/90 border-primary/60 pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm font-medium'>
          <Upload aria-hidden='true' className='text-primary size-7' />
          {t('drop-title')}
        </div>
      ) : null}
      {edit ? (
        <LibraryEditDialog
          edit={edit}
          folders={[...folderIndex.folders.values()]}
          onClose={() => setEdit(null)}
          onSubmit={submitEdit}
        />
      ) : null}
      {preview ? (
        <PhotoPreview asset={preview} onClose={() => setPreviewId(null)} />
      ) : null}
    </section>
  )
}
