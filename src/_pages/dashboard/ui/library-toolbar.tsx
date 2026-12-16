'use client'

import {
  Download,
  Ellipsis,
  Eye,
  FolderInput,
  Heart,
  ImagePlus,
  ListFilter,
  Minus,
  PencilLine,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useFormatter, useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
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
  frostedHighlight,
  frostedIndicator,
  frostedMenu,
  frostedPill,
  frostedSegments,
} from '@/shared/ui/frosted'
import { Input } from '@/shared/ui/input'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { Spinner } from '@/shared/ui/spinner'
import type { AssetItem } from '../model/asset-loader'
import {
  type AssetSortKey,
  type LibraryScale,
  useAssetsStore,
} from '../model/assets-store'
import type { LibraryEdit } from './library-dialogs'
import { PhotosSidebarToggle } from './photos-toolbar'

const libraryScales = [
  'years',
  'months',
  'all',
] as const satisfies readonly LibraryScale[]

function LibraryScaleTabs({
  value,
  onChange,
}: {
  value: LibraryScale
  onChange: (scale: LibraryScale) => void
}) {
  const t = useTranslations('dashboard.assets.library-scale')
  const [hovered, setHovered] = useState<LibraryScale | null>(null)
  const reduced = useReducedMotion()
  const activeIndex = libraryScales.indexOf(value)
  const hoverIndex = hovered === null ? -1 : libraryScales.indexOf(hovered)
  const showHover = hoverIndex >= 0 && hoverIndex !== activeIndex
  const highlightIndex = useRef(activeIndex)
  if (showHover) highlightIndex.current = hoverIndex
  // Translate by the thumb's own width. Every segment is that same width,
  // so the thumb only slides — it never stretches between labels.
  const slide = {
    duration: reduced ? 0 : 0.42,
    type: 'spring' as const,
    bounce: 0,
  }
  return (
    <fieldset
      aria-label={t('label')}
      className={cn(frostedPill, 'h-9 w-fit shrink-0 p-1')}
      onPointerLeave={() => setHovered(null)}
    >
      <div className='relative grid h-full grid-cols-[repeat(3,max-content)]'>
        <motion.span
          aria-hidden='true'
          initial={false}
          animate={{ x: `${activeIndex * 100}%` }}
          transition={slide}
          className={cn(
            frostedIndicator,
            'pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full',
          )}
        />
        <motion.span
          aria-hidden='true'
          initial={false}
          animate={{
            x: `${highlightIndex.current * 100}%`,
            opacity: showHover ? 1 : 0,
          }}
          transition={{
            x: slide,
            opacity: { duration: reduced ? 0 : 0.12 },
          }}
          className={cn(
            frostedHighlight,
            'pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full',
          )}
        />
        {libraryScales.map((scale) => {
          const active = value === scale
          return (
            <button
              key={scale}
              type='button'
              aria-pressed={active}
              title={t(`${scale}-hint`)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setHovered(scale)
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible'))
                  setHovered(scale)
              }}
              onBlur={() => setHovered(null)}
              onClick={() => onChange(scale)}
              className={cn(
                'focus-visible:ring-ring relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full px-3 text-xs font-medium transition-colors duration-200 outline-none focus-visible:ring-2',
                active
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className='grid'>
                {libraryScales.map((item) => (
                  <span
                    key={item}
                    aria-hidden={item === scale ? undefined : true}
                    className={cn(
                      'col-start-1 row-start-1 whitespace-nowrap',
                      item !== scale && 'invisible',
                    )}
                  >
                    {t(item)}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

const librarySortOptions = [
  'dateTaken',
  'imported',
  'modified',
  'name',
] as const satisfies readonly AssetSortKey[]

function AspectRatioGridIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg aria-hidden='true' className='size-4' fill='none' viewBox='0 0 16 16'>
      <rect
        height='6.5'
        rx='1.5'
        stroke='currentColor'
        strokeWidth={1.5}
        width='8.5'
        x='3.75'
        y='4.75'
      />
      {expanded ? (
        <>
          <path d='M8 3.25 5.75 1h4.5L8 3.25Z' fill='currentColor' />
          <path d='M8 12.75 5.75 15h4.5L8 12.75Z' fill='currentColor' />
        </>
      ) : (
        <>
          <path d='M8 1 5.75 3.25h4.5L8 1Z' fill='currentColor' />
          <path d='M8 15 5.75 12.75h4.5L8 15Z' fill='currentColor' />
        </>
      )}
    </svg>
  )
}

export function LibraryToolbar({
  sidebarOpen,
  onExpand,
  dateRange,
  importing,
  onImportFiles,
  onImportFolder,
  openPreview,
  selectedAsset,
  setEdit,
  onScaleChange,
}: {
  sidebarOpen: boolean
  onExpand: () => void
  dateRange: { start: Date; end: Date } | null
  importing: boolean
  onImportFiles: () => void
  onImportFolder: () => void
  openPreview: (asset: AssetItem) => void
  selectedAsset?: AssetItem
  setEdit: (edit: LibraryEdit) => void
  onScaleChange: (scale: LibraryScale) => void
}) {
  const t = useTranslations('dashboard.assets')
  const format = useFormatter()
  const state = useAssetsStore()
  const {
    zoom,
    libraryScale,
    libraryAspectGrid,
    libraryFilterFavorites,
    searchQuery,
    librarySort: { sortBy, sortDir },
  } = state

  const dateSubtitle = dateRange
    ? dateRange.start.toISOString().slice(0, 10) ===
      dateRange.end.toISOString().slice(0, 10)
      ? format.dateTime(dateRange.start, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        })
      : format.dateTimeRange(dateRange.start, dateRange.end, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        })
    : null

  const aspectLabel = t(
    libraryAspectGrid ? 'library-grid-square' : 'library-grid-aspect',
  )
  const showGridControls = libraryScale === 'all'

  return (
    <header className='flex shrink-0 flex-col gap-2 px-3 py-2 sm:px-4'>
      <div className='grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'>
        {/* Left: Sidebar toggle + Library title & date range */}
        <div className='flex min-w-0 items-center gap-2 sm:justify-self-start'>
          {!sidebarOpen && <SidebarTrigger className='shrink-0 md:hidden' />}
          <div
            inert={sidebarOpen}
            className={cn(
              'shrink-0 lg:motion-safe:[transition:width_var(--panel-duration)_var(--panel-ease),opacity_150ms_ease-out]',
              sidebarOpen
                ? 'opacity-0 max-lg:hidden lg:-mr-2 lg:w-0'
                : 'lg:w-9',
            )}
          >
            <PhotosSidebarToggle open={false} onClick={onExpand} />
          </div>
          <div className='flex min-w-0 flex-col leading-tight'>
            <h1 className='truncate text-sm font-semibold tracking-tight'>
              {t('library')}
            </h1>
            <p
              className={cn(
                'min-h-[1.25em] truncate text-[11px] leading-tight tabular-nums',
                dateSubtitle
                  ? 'text-muted-foreground group-data-scrolled/toolbar:text-foreground'
                  : 'invisible',
              )}
            >
              {dateSubtitle ?? '\u00a0'}
            </p>
          </div>
        </div>

        {/* Center: Zoom (- / +) and Years / Months / All Photos */}
        <div className='order-3 flex items-center justify-center gap-2 sm:order-0'>
          <div
            className={cn(
              frostedPill,
              frostedSegments,
              'flex h-9 shrink-0 items-center px-1',
            )}
          >
            <Button
              aria-label={t('zoom-out')}
              className='size-7 cursor-pointer'
              disabled={!showGridControls || zoom >= 5}
              onClick={() => state.setZoom(zoom + 1)}
              size='icon'
              title={t('zoom-out')}
              type='button'
              variant='ghost'
            >
              <Minus className='size-3.5' />
            </Button>
            <span
              aria-hidden='true'
              className='mx-0.5 h-4 w-px bg-black/15 dark:bg-white/20'
            />
            <Button
              aria-label={t('zoom-in')}
              className='size-7 cursor-pointer'
              disabled={!showGridControls || zoom <= 1}
              onClick={() => state.setZoom(zoom - 1)}
              size='icon'
              title={t('zoom-in')}
              type='button'
              variant='ghost'
            >
              <Plus className='size-3.5' />
            </Button>
          </div>

          <LibraryScaleTabs value={libraryScale} onChange={onScaleChange} />
        </div>

        {/* Right: Aspect toggle + Filter/Import/More + Search */}
        <div
          className={cn(
            'order-2 flex min-w-0 items-center justify-end gap-2 sm:order-0 sm:justify-self-end',
            !selectedAsset && 'sm:pl-7.5',
          )}
        >
          <div
            className={cn(
              frostedPill,
              frostedSegments,
              'flex h-9 shrink-0 items-center gap-0.5 px-1 motion-safe:transition-[margin-left] motion-safe:duration-200 motion-safe:ease-out',
              !showGridControls && 'ml-7.5',
            )}
          >
            {/* Trade the button and gap for an equal outer margin so the tabs stay put. */}
            <div
              inert={!showGridControls}
              className={cn(
                'flex shrink-0 justify-end motion-safe:transition-[width,margin-right,opacity,visibility] motion-safe:duration-200 motion-safe:ease-out',
                showGridControls ? 'w-7' : 'invisible -mr-0.5 w-0 opacity-0',
              )}
            >
              <Button
                aria-label={aspectLabel}
                aria-pressed={libraryAspectGrid}
                className='size-7 cursor-pointer'
                onClick={state.toggleLibraryAspectGrid}
                size='icon'
                title={aspectLabel}
                type='button'
                variant='ghost'
              >
                <AspectRatioGridIcon expanded={libraryAspectGrid} />
              </Button>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t('library-filter')}
                render={
                  <Button
                    className='relative size-7 cursor-pointer'
                    size='icon'
                    title={t('library-filter')}
                    variant='ghost'
                  />
                }
              >
                <ListFilter className='size-4' />
                {libraryFilterFavorites ? (
                  <span
                    aria-hidden='true'
                    className='absolute top-1 right-1 size-1.5 rounded-full bg-[#007aff] dark:bg-[#00aaff]'
                  />
                ) : null}
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align='end'
                className={cn(frostedMenu, 'min-w-44')}
              >
                <DropdownMenuCheckboxItem
                  checked={libraryFilterFavorites}
                  onCheckedChange={(checked) =>
                    state.setLibraryFilterFavorites(Boolean(checked))
                  }
                >
                  <Heart />
                  {t('library-favorites-only')}
                </DropdownMenuCheckboxItem>
                {libraryScale === 'all' && (
                  <>
                    {' '}
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      aria-label={t('sort.label')}
                      onValueChange={(value) => {
                        const option = librarySortOptions.find(
                          (key) => key === value,
                        )
                        if (option) state.setSortBy(option)
                      }}
                      value={sortBy}
                    >
                      {librarySortOptions.map((key) => (
                        <DropdownMenuRadioItem
                          closeOnClick
                          key={key}
                          value={key}
                        >
                          {t(`sort.${key}`)}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  aria-label={t('sort.direction')}
                  onValueChange={(value) => {
                    if (value === 'asc' || value === 'desc')
                      state.setSortDir(value)
                  }}
                  value={sortDir}
                >
                  <DropdownMenuRadioItem closeOnClick value='asc'>
                    {t('sort.ascending')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem closeOnClick value='desc'>
                    {t('sort.descending')}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t('import')}
                render={
                  <Button
                    className='size-7 cursor-pointer'
                    disabled={importing}
                    size='icon'
                    title={t('import')}
                    variant='ghost'
                  />
                }
              >
                {importing ? <Spinner /> : <ImagePlus className='size-4' />}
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

            {selectedAsset ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t('options')}
                  render={
                    <Button
                      className='size-7 cursor-pointer'
                      size='icon'
                      title={t('options')}
                      variant='ghost'
                    />
                  }
                >
                  <Ellipsis className='size-4' />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align='end'
                  className={cn(frostedMenu, 'w-48')}
                >
                  <DropdownMenuItem onClick={() => openPreview(selectedAsset)}>
                    <Eye />
                    {t('preview')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => state.setFlag(selectedAsset.id, 'pick')}
                  >
                    <Heart
                      className={cn(
                        selectedAsset.flag === 'pick' && 'fill-current',
                      )}
                    />
                    {t('inspector.pick')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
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
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => state.removeAsset(selectedAsset.id)}
                    variant='destructive'
                  >
                    <Trash2 />
                    {t('delete-selected')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>

          <div className='relative w-32 min-w-0 sm:w-40 xl:w-48'>
            <Search
              aria-hidden='true'
              className='text-muted-foreground pointer-events-none absolute inset-y-0 left-2.5 z-10 my-auto size-4'
            />
            <Input
              aria-label={t('search-placeholder')}
              className={cn(frostedPill, 'h-9 min-w-0 pl-8 text-sm')}
              onChange={(event) =>
                state.setSearchQuery(event.currentTarget.value)
              }
              placeholder={t('search-placeholder')}
              type='search'
              value={searchQuery}
            />
          </div>
        </div>
      </div>
    </header>
  )
}
