'use client'

import { Download, FolderInput, FolderOpen, Upload } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import {
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  useMemo,
  useRef,
  useState,
} from 'react'
import { cn } from '@/shared/lib/cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { frostedHover, frostedPill } from '@/shared/ui/frosted'
import { readDroppedFiles } from '../model/asset-drop'
import { type AssetItem, loadLocalAssets } from '../model/asset-loader'
import {
  filterAndSortAssets,
  getLocationSort,
  useAssetsStore,
} from '../model/assets-store'
import {
  getFolderIndex,
  getFolderTrail,
  groupPhotosByMonth,
  isInFolder,
  type LibraryLocation,
  libraryRoot,
  photosForLocation,
} from '../model/photo-library'
import { AssetInspector } from './asset-inspector'
import { AssetsMap } from './assets-map'
import {
  type LibraryEdit,
  LibraryEditDialog,
  PhotoPreview,
} from './library-dialogs'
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

export function AssetsWorkspace() {
  const t = useTranslations('dashboard.assets')
  const format = useFormatter()
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const browser = useRef<HTMLElement>(null)
  const importingRef = useRef(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [importing, setImporting] = useState(false)
  const [importNotice, setImportNotice] = useState<{
    kind: 'empty' | 'partial'
    count: number
  } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [edit, setEdit] = useState<LibraryEdit | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const state = useAssetsStore()

  const { assets, folderPaths, searchQuery, layout, zoom } = state
  const { sortBy, sortDir } = getLocationSort(state)
  const location = state.locations[state.locationIndex] ?? libraryRoot
  const path = location.kind === 'folder' ? location.path : ''
  const query = searchQuery.trim().toLowerCase()
  const isSearching = query.length > 0
  const activeView = location.kind === 'map' ? 'map' : layout
  const showImportPrompt =
    !isSearching &&
    !assets.length &&
    (location.kind === 'library' ||
      (location.kind === 'folder' && !folderPaths.length))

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

  const visibleAssets = useMemo(
    () =>
      filterAndSortAssets(photosForLocation(assets, location, isSearching), {
        searchQuery,
        sortBy,
        sortDir,
      }),
    [assets, location, isSearching, searchQuery, sortBy, sortDir],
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

  const selectedAsset = visibleAssets.find(
    (asset) => asset.id === state.selectedId,
  )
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
    const id = target.closest<HTMLElement>('[data-asset-id]')?.dataset.assetId
    const index = orderedAssets.findIndex((asset) => asset.id === id)
    const focused = orderedAssets[index]
    if (!focused) return
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      openPreview(focused)
      return
    }
    if (event.key === 'Escape' && selectedAsset) {
      event.preventDefault()
      state.selectAsset(null)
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
    setImportNotice(null)
    try {
      const { files, paths } = await getFiles()
      const loaded = await loadLocalAssets(files, paths)
      state.addAssets(loaded, path)
      if (loaded.length === 0) setImportNotice({ kind: 'empty', count: 0 })
      else if (loaded.length < files.length)
        setImportNotice({
          kind: 'partial',
          count: files.length - loaded.length,
        })
    } catch {
      setImportNotice({ kind: 'empty', count: 0 })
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

  function submitEdit(value: string) {
    if (!edit) return null
    if (edit.kind === 'rename') return state.renameAsset(edit.asset.id, value)
    if (edit.kind === 'move') return state.moveAsset(edit.asset.id, value)
    return state.createFolder(path, value)
  }

  const fileProps = {
    assets: visibleAssets,
    selectedId: selectedAsset?.id ?? null,
    onSelect: state.selectAsset,
    onPreview: openPreview,
  }

  return (
    <section
      aria-label={t('title')}
      className='bg-background border-border relative flex h-full min-h-0 flex-1 flex-col overflow-hidden md:rounded-xl md:border dark:bg-[#1e1e1e] dark:text-[#e6e6e6]'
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

          {importNotice ? (
            <p
              className='text-muted-foreground bg-muted/40 border-border border-b px-4 py-2 text-xs'
              role='status'
            >
              {importNotice.kind === 'empty'
                ? t('import-empty')
                : t('import-skipped', { count: importNotice.count })}
            </p>
          ) : null}

          <div
            className={cn(
              'relative flex min-h-0 flex-1 flex-col overflow-hidden xl:flex-row',
              location.kind === 'map' && 'pointer-events-none',
            )}
          >
            <section
              aria-label={currentName}
              className={cn(
                'focus-visible:ring-ring min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain outline-none focus-visible:ring-1 focus-visible:ring-inset',
                location.kind === 'map'
                  ? 'pointer-events-none overflow-hidden p-0'
                  : 'p-3 sm:p-4',
              )}
              onKeyDown={handleBrowserKey}
              ref={browser}
            >
              {location.kind === 'map' ? null : !visibleFolders.length &&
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
                    {isSearching
                      ? t('no-results')
                      : t(showImportPrompt ? 'empty-title' : 'empty-location')}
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
              ) : collections ? (
                <div className={cn('flex flex-col gap-7', iconSizes[zoom])}>
                  {collections.map(([month, items]) => (
                    <section key={month}>
                      <h3 className='mb-3 text-base font-semibold'>
                        {format.dateTime(new Date(`${month}-01T00:00:00Z`), {
                          year: 'numeric',
                          month: 'long',
                          timeZone: 'UTC',
                        })}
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
              ) : layout === 'list' || layout === 'columns' || isSearching ? (
                <PhotoList
                  {...fileProps}
                  folders={visibleFolders}
                  onOpen={openFolder}
                  showPath={isSearching || location.kind !== 'folder'}
                />
              ) : (
                <div
                  className={cn(
                    layout === 'grid' ? iconGridClass : 'flex flex-col gap-5',
                    iconSizes[zoom],
                  )}
                >
                  {visibleFolders.length > 0 ? (
                    layout === 'grid' ? (
                      <AlbumFolderTiles
                        folders={visibleFolders}
                        onOpen={openFolder}
                      />
                    ) : (
                      <div className={iconGridClass}>
                        <AlbumFolderTiles
                          folders={visibleFolders}
                          onOpen={openFolder}
                        />
                      </div>
                    )
                  ) : null}
                  {visibleAssets.length > 0 ? (
                    <PhotoGallery
                      items={visibleAssets}
                      layout={layout}
                      onPreview={openPreview}
                      onSelect={state.selectAsset}
                      selectedId={selectedAsset?.id ?? null}
                      showInspector={Boolean(selectedAsset)}
                      zoom={zoom}
                    />
                  ) : null}
                </div>
              )}
            </section>

            {selectedAsset ? (
              <AssetInspector
                className={
                  location.kind === 'map' ? 'pointer-events-auto' : undefined
                }
                asset={selectedAsset}
                key={selectedAsset.id}
                onAddTag={state.addTag}
                onRemoveTag={state.removeTag}
                onSetDescription={state.setDescription}
                onSetFlag={state.setFlag}
                onSetRating={state.setRating}
              />
            ) : null}
          </div>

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
