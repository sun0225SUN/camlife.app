import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns2,
  Columns3,
  Download,
  Ellipsis,
  Eye,
  Folder,
  FolderInput,
  FolderPlus,
  GalleryThumbnails,
  GalleryVertical,
  GalleryVerticalEnd,
  Grid2x2,
  Heart,
  ImagePlus,
  LayoutDashboard,
  LayoutGrid,
  Library,
  List,
  ListFilter,
  Map as MapIcon,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  Search,
  Trash2,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  frostedHover,
  frostedMenu,
  frostedPill,
  frostedSegments,
} from '@/shared/ui/frosted'
import { Input } from '@/shared/ui/input'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { Spinner } from '@/shared/ui/spinner'
import type { AssetItem } from '../model/asset-loader'
import {
  type AssetLayoutMode,
  type AssetSortKey,
  getLocationSort,
  useAssetsStore,
} from '../model/assets-store'
import {
  albumsRoot,
  type LibraryLocation,
  libraryRoot,
  sameLibraryLocation,
} from '../model/photo-library'
import type { LibraryEdit } from './library-dialogs'

const viewOptions = [
  { key: 'grid', icon: LayoutGrid },
  { key: 'list', icon: List },
  { key: 'columns', icon: Columns3 },
  { key: 'filmstrip', icon: GalleryThumbnails },
] as const

const sortOptions = [
  'none',
  'name',
  'type',
  'imported',
  'activity',
  'viewed',
  'modified',
  'dateTaken',
  'size',
  'tags',
] as const satisfies readonly AssetSortKey[]

const photoLayouts = [
  { key: 'tiles', icon: Grid2x2 },
  { key: 'justified', icon: LayoutDashboard },
  { key: 'waterfall', icon: Columns2 },
] as const

function LocationGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <>
      <div className='flex shrink-0 gap-1 lg:hidden'>{children}</div>
      <Collapsible defaultOpen className='hidden shrink-0 pt-3 lg:block'>
        <h3>
          <CollapsibleTrigger className='group/section text-muted-foreground focus-visible:ring-ring flex h-6 w-full cursor-pointer items-center justify-between rounded-md px-1.5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset dark:text-white/40'>
            {title}
            <ChevronLeft
              aria-hidden='true'
              className='size-4 stroke-[2.5] opacity-0 group-hover/section:opacity-100 group-focus-visible/section:opacity-100 group-aria-expanded/section:-rotate-90 motion-safe:[transition:rotate_260ms_cubic-bezier(0.37,0,0.2,1),opacity_120ms_ease-out] dark:text-white/60'
            />
          </CollapsibleTrigger>
        </h3>
        <CollapsibleContent className='h-(--collapsible-panel-height) overflow-hidden data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-safe:[transition:height_var(--sidebar-spring),opacity_180ms_ease-out] motion-safe:data-closed:[transition:height_280ms_cubic-bezier(0.37,0,0.2,1),opacity_220ms_ease-in]'>
          <div className='flex flex-col gap-1 pt-0.5'>{children}</div>
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

const minSidebarWidth = 152
const maxSidebarWidth = 360

export function PhotosSidebar({
  current,
  open,
  onCollapse,
  onNavigate,
  categories,
}: {
  current: LibraryLocation
  open: boolean
  onCollapse: () => void
  onNavigate: (location: LibraryLocation) => void
  categories: { id: string; name: string; count: number; isDefault: boolean }[]
}) {
  const t = useTranslations('dashboard.assets')

  const sidebar = useRef<HTMLElement>(null)
  const dragOffset = useRef(0)
  const [preferredWidth, setPreferredWidth] = useState<number>()
  const [widthLimit, setWidthLimit] = useState(maxSidebarWidth)
  const [defaultWidth, setDefaultWidth] = useState(216)
  const width = Math.min(preferredWidth ?? defaultWidth, widthLimit)

  useEffect(() => {
    const workspace = sidebar.current?.parentElement
    if (!workspace) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      // Leave enough space for navigation, view controls and search.
      setWidthLimit(
        Math.max(
          minSidebarWidth,
          Math.min(maxSidebarWidth, Math.floor(entry.contentRect.width) - 560),
        ),
      )
      setDefaultWidth(window.innerWidth >= 1280 ? 216 : 192)
    })
    observer.observe(workspace)
    return () => observer.disconnect()
  }, [])

  function resize(next: number) {
    setPreferredWidth(
      Math.max(minSidebarWidth, Math.min(widthLimit, Math.round(next))),
    )
  }

  function locationButton(
    location: LibraryLocation,
    label: string,
    icon: ReactNode,
  ) {
    const active =
      location.kind === 'folder'
        ? current.kind === 'folder' && current.path === location.path
        : sameLibraryLocation(current, location)
    return (
      <button
        key={
          location.kind === 'folder' ? `folder:${location.path}` : location.kind
        }
        aria-current={active ? 'location' : undefined}
        className={cn(
          'focus-visible:ring-ring flex h-8 min-w-0 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset lg:px-3',
          active
            ? 'dark:bg-sidebar-accent dark:text-sidebar-accent-foreground bg-black/10 font-semibold'
            : 'dark:hover:bg-sidebar-accent/50 hover:bg-black/5',
        )}
        onClick={() => onNavigate(location)}
        title={label}
        type='button'
      >
        <span
          aria-hidden='true'
          className='grid size-4.5 shrink-0 place-items-center text-[#007aff] dark:text-[#00aaff]'
        >
          {icon}
        </span>
        <span className='truncate'>{label}</span>
      </button>
    )
  }

  return (
    <aside
      ref={sidebar}
      id='photos-sidebar'
      inert={!open}
      style={{ width, marginLeft: open ? 0 : -width }}
      className={cn(
        !open && 'max-lg:hidden',
        'bg-sidebar text-sidebar-foreground border-border relative flex min-h-0 shrink-0 flex-col border-b max-lg:w-full! lg:border-r lg:border-b-0 lg:motion-safe:[transition:margin-left_var(--panel-duration)_var(--panel-ease)]',
      )}
    >
      <div className='flex h-12 shrink-0 items-center gap-2 px-2.5 md:px-4'>
        <SidebarTrigger className='shrink-0 md:hidden' />
        <h2 className='truncate text-sm font-semibold'>{t('title')}</h2>
        <PhotosSidebarToggle open onClick={onCollapse} />
      </div>
      <nav
        aria-label={t('locations')}
        className='flex shrink-0 gap-1 overflow-auto px-2 pb-3 lg:min-h-0 lg:shrink lg:flex-col lg:pt-1'
      >
        {locationButton(
          libraryRoot,
          t('library'),
          <Library className='size-5' />,
        )}
        {locationButton(
          { kind: 'collections' },
          t('collections'),
          <GalleryVerticalEnd className='size-4.5' />,
        )}
        {locationButton(
          { kind: 'map' },
          t('map-title'),
          <MapIcon className='size-4.5' />,
        )}
        <LocationGroup title={t('albums')}>
          {locationButton(
            albumsRoot,
            t('all-albums'),
            <GalleryVertical className='size-4.5' />,
          )}
          {categories.map((category) =>
            locationButton(
              { kind: 'folder', path: category.name },
              category.name,
              <Folder className='size-4.5' />,
            ),
          )}
        </LocationGroup>
        <LocationGroup title={t('pinned')}>
          {locationButton(
            { kind: 'favorites' },
            t('favorites'),
            <Heart className='size-4.5' />,
          )}
        </LocationGroup>
        <LocationGroup title={t('utilities')}>
          {locationButton(
            { kind: 'recent' },
            t('recent'),
            <Clock className='size-4.5' />,
          )}
        </LocationGroup>
      </nav>
      <hr
        aria-label={t('resize-sidebar')}
        aria-orientation='vertical'
        aria-valuemin={minSidebarWidth}
        aria-valuemax={widthLimit}
        aria-valuenow={width}
        tabIndex={0}
        // Only enable hit testing once the divider has stopped moving.
        className={cn(
          open
            ? 'lg:motion-safe:[transition:visibility_0s_var(--panel-duration)]'
            : 'invisible',
          'absolute inset-y-0 -right-1.5 z-10 hidden h-auto w-3 cursor-ew-resize touch-none border-0 outline-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 focus-visible:after:bg-sky-500 lg:block',
        )}
        onDoubleClick={() => setPreferredWidth(undefined)}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || !sidebar.current) return
          dragOffset.current =
            event.clientX - sidebar.current.getBoundingClientRect().right
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (
            !event.currentTarget.hasPointerCapture(event.pointerId) ||
            !sidebar.current
          )
            return
          resize(
            event.clientX -
              sidebar.current.getBoundingClientRect().left -
              dragOffset.current,
          )
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 32 : 8
          switch (event.key) {
            case 'ArrowLeft':
              resize(width - step)
              break
            case 'ArrowRight':
              resize(width + step)
              break
            case 'Home':
              resize(minSidebarWidth)
              break
            case 'End':
              resize(widthLimit)
              break
            default:
              return
          }
          event.preventDefault()
        }}
      />
    </aside>
  )
}

export function PhotosSidebarToggle({
  open,
  onClick,
}: {
  open: boolean
  onClick: () => void
}) {
  const t = useTranslations('dashboard.assets')
  const label = t(open ? 'hide-sidebar' : 'show-sidebar')
  const Icon = open ? PanelLeftClose : PanelLeftOpen
  return (
    <button
      type='button'
      aria-controls='photos-sidebar'
      aria-expanded={open}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        frostedPill,
        frostedHover,
        'flex size-9 shrink-0 cursor-pointer items-center justify-center',
        open && 'ml-auto',
      )}
    >
      <Icon className='size-4' />
    </button>
  )
}

export function PhotosToolbar({
  sidebarOpen,
  onExpand,
  currentName,
  folderLocation,
  importing,
  onImportFiles,
  onImportFolder,
  openFolder,
  openPreview,
  selectedAsset,
  setEdit,
  trail,
}: {
  sidebarOpen: boolean
  onExpand: () => void
  currentName: string
  folderLocation: boolean
  importing: boolean
  onImportFiles: () => void
  onImportFolder: () => void
  openFolder: (path: string) => void
  openPreview: (asset: AssetItem) => void
  selectedAsset?: AssetItem
  setEdit: (edit: LibraryEdit) => void
  trail: { name: string; path: string }[]
}) {
  const t = useTranslations('dashboard.assets')
  const state = useAssetsStore()
  const { layout } = state
  const isMap = state.locations[state.locationIndex]?.kind === 'map'

  function changeView(view: AssetLayoutMode | 'map') {
    if (view === 'map') state.navigate({ kind: 'map' })
    else state.setLayout(view)
  }

  return (
    <header
      className={cn(
        'flex shrink-0 flex-col gap-1.5 px-2 pb-2 sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:pb-0',
        isMap &&
          'pointer-events-none relative z-10 bg-transparent [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto',
      )}
    >
      <div className='flex h-12 min-w-0 flex-1 items-center gap-2'>
        {!sidebarOpen && <SidebarTrigger className='shrink-0 md:hidden' />}
        <div
          inert={sidebarOpen}
          className={cn(
            'shrink-0 lg:motion-safe:[transition:width_var(--panel-duration)_var(--panel-ease),opacity_150ms_ease-out]',
            sidebarOpen ? 'opacity-0 max-lg:hidden lg:-mr-2 lg:w-0' : 'lg:w-9',
          )}
        >
          <PhotosSidebarToggle open={false} onClick={onExpand} />
        </div>
        <div
          className={cn(
            frostedPill,
            frostedSegments,
            'flex h-9 shrink-0 items-center px-1',
          )}
        >
          <Button
            aria-label={t('back')}
            disabled={state.locationIndex === 0}
            onClick={() => state.stepHistory(-1)}
            size='icon'
            title={t('back')}
            type='button'
            variant='ghost'
          >
            <ChevronLeft />
          </Button>
          <span
            aria-hidden='true'
            className='h-4 w-px bg-black/15 dark:bg-white/25'
          />
          <Button
            aria-label={t('forward')}
            disabled={state.locationIndex + 1 >= state.locations.length}
            onClick={() => state.stepHistory(1)}
            size='icon'
            title={t('forward')}
            type='button'
            variant='ghost'
          >
            <ChevronRight />
          </Button>
        </div>
        <nav
          aria-label={t('path')}
          className='flex min-w-0 flex-1 items-center gap-0.5 text-sm whitespace-nowrap'
        >
          {trail.length > 0 ? (
            <span className='hidden max-w-[70%] min-w-0 items-center gap-0.5 overflow-x-auto sm:flex'>
              <Button
                className='text-muted-foreground shrink-0'
                onClick={() => openFolder('')}
                size='xs'
                type='button'
                variant='ghost'
              >
                {t('all-albums')}
              </Button>
              {trail.slice(0, -1).map((folder) => (
                <span
                  className='flex shrink-0 items-center gap-1'
                  key={folder.path}
                >
                  <span aria-hidden='true' className='text-muted-foreground'>
                    /
                  </span>
                  <Button
                    className='max-w-32'
                    onClick={() => openFolder(folder.path)}
                    size='xs'
                    title={folder.name}
                    type='button'
                    variant='ghost'
                  >
                    <span className='truncate'>{folder.name}</span>
                  </Button>
                </span>
              ))}
              <span aria-hidden='true' className='text-muted-foreground'>
                /
              </span>
            </span>
          ) : null}
          <span
            aria-current='location'
            className='max-w-56 min-w-0 truncate px-1 font-semibold'
            title={currentName}
          >
            {currentName}
          </span>
        </nav>
        <div
          className={cn(
            frostedPill,
            frostedSegments,
            'flex h-9 shrink-0 items-center gap-0.5 px-1',
          )}
        >
          <Button
            aria-label={t('edit.create')}
            disabled={!folderLocation}
            onClick={() => setEdit({ kind: 'create' })}
            size='icon'
            title={t('edit.create')}
            type='button'
            variant='ghost'
          >
            <FolderPlus />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t('import')}
              render={
                <Button
                  disabled={importing}
                  size='icon'
                  title={t('import')}
                  variant='ghost'
                />
              }
            >
              {importing ? <Spinner /> : <ImagePlus />}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className={cn(frostedMenu, 'min-w-40')}
            >
              <DropdownMenuItem onClick={onImportFiles}>
                <ImagePlus />
                {t('import-files')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onImportFolder}>
                <FolderInput />
                {t('import-folder')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t('options')}
              render={
                <Button size='icon' title={t('options')} variant='ghost' />
              }
            >
              <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className={cn(frostedMenu, 'w-48')}
            >
              <DropdownMenuCheckboxItem
                checked={isMap}
                onCheckedChange={(checked) =>
                  changeView(checked ? 'map' : layout)
                }
              >
                <MapIcon />
                {t('map-view')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={layout}
                onValueChange={(value) => changeView(value as AssetLayoutMode)}
              >
                {photoLayouts.map(({ key, icon: Icon }) => (
                  <DropdownMenuRadioItem key={key} value={key}>
                    <Icon />
                    {t(`layout.${key}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              {selectedAsset ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => openPreview(selectedAsset)}>
                    <Eye />
                    {t('preview')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      setEdit({ kind: 'rename', asset: selectedAsset })
                    }
                  >
                    <PencilLine />
                    {t('edit.rename')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      setEdit({ kind: 'move', asset: selectedAsset })
                    }
                  >
                    <FolderInput />
                    {t('edit.move')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={
                      <a
                        download={selectedAsset.name}
                        href={selectedAsset.url}
                      />
                    }
                  >
                    <Download />
                    {t('download')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => state.removeAsset(selectedAsset.id)}
                    variant='destructive'
                  >
                    <Trash2 />
                    {t('delete-selected')}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <PhotoViewControls onViewChange={changeView} />
    </header>
  )
}

function PhotoViewControls({
  onViewChange,
}: {
  onViewChange: (view: AssetLayoutMode) => void
}) {
  const t = useTranslations('dashboard.assets')
  const state = useAssetsStore()
  const { layout, searchQuery, setSortBy, setSortDir, setSearchQuery } = state
  const { sortBy, sortDir } = getLocationSort(state)
  const inPhotoLayout = photoLayouts.some(({ key }) => key === layout)

  return (
    <div className='flex min-w-0 shrink-0 items-center gap-2 sm:max-w-[65%]'>
      <fieldset
        aria-label={t('layout.label')}
        className={cn(
          frostedPill,
          frostedSegments,
          'flex h-9 min-w-0 shrink-0 items-center gap-0.5 px-1',
        )}
      >
        {viewOptions.map(({ key, icon: Icon }) => {
          const active =
            state.locations[state.locationIndex]?.kind !== 'map' &&
            (key === layout || (key === 'grid' && inPhotoLayout))
          const label = t(`layout.${key}`)
          return (
            <span
              className='not-first:before:bg-border relative flex not-first:pl-1 not-first:before:absolute not-first:before:inset-y-2 not-first:before:left-0 not-first:before:w-px'
              key={key}
            >
              <Button
                aria-label={label}
                aria-pressed={active}
                className='text-muted-foreground rounded-full dark:text-white'
                onClick={() => onViewChange(key)}
                size='icon'
                title={label}
                type='button'
                variant='ghost'
              >
                <Icon />
              </Button>
            </span>
          )
        })}
      </fieldset>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t('sort.label')}
          render={
            <Button
              className={cn(frostedPill, frostedHover, 'h-9 px-2.5')}
              size='default'
              title={t('sort.label')}
              variant='ghost'
            />
          }
        >
          <ListFilter aria-hidden='true' />
          <ChevronDown
            aria-hidden='true'
            className='text-muted-foreground size-3.5'
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='start'
          className={cn(frostedMenu, 'min-w-44')}
        >
          <DropdownMenuRadioGroup
            aria-label={t('sort.label')}
            onValueChange={(value) => {
              const option = sortOptions.find((key) => key === value)
              if (option) setSortBy(option)
            }}
            value={sortBy}
          >
            {sortOptions.map((key) => (
              <DropdownMenuRadioItem closeOnClick key={key} value={key}>
                {t(`sort.${key}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            aria-label={t('sort.direction')}
            onValueChange={(value) => {
              if (value === 'asc' || value === 'desc') setSortDir(value)
            }}
            value={sortDir}
          >
            <DropdownMenuRadioItem
              closeOnClick
              disabled={sortBy === 'none'}
              value='asc'
            >
              {t('sort.ascending')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              closeOnClick
              disabled={sortBy === 'none'}
              value='desc'
            >
              {t('sort.descending')}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className='relative min-w-0 flex-1 sm:w-40 xl:w-56'>
        <Search
          aria-hidden='true'
          className='text-muted-foreground pointer-events-none absolute inset-y-0 left-2.5 z-10 my-auto size-4'
        />
        <Input
          aria-label={t('search-placeholder')}
          className={cn(frostedPill, 'h-9 min-w-0 pl-8 text-sm')}
          onChange={(event) => setSearchQuery(event.currentTarget.value)}
          placeholder={t('search-placeholder')}
          type='search'
          value={searchQuery}
        />
      </div>
    </div>
  )
}
