'use client'

import { Heart, Star } from 'lucide-react'
import { type MotionProps, motion, useReducedMotion } from 'motion/react'
import { useFormatter, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { cn } from '@/shared/lib/cn'
import type { AssetItem } from '../model/asset-loader'
import type { LibraryScale } from '../model/assets-store'
import {
  getAssetDate,
  getPeriodCover,
  groupPhotosByMonth,
  groupPhotosByYear,
} from '../model/photo-library'

const ASPECT_GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-3',
  2: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  3: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  4: 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
  5: 'grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8',
}

const SEAMLESS_GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  2: 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5',
  3: 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7',
  4: 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 xl:grid-cols-9',
  5: 'grid-cols-5 sm:grid-cols-7 lg:grid-cols-9 xl:grid-cols-11',
}

function LibraryItemBadges({ item }: { item: AssetItem }) {
  if (item.flag !== 'pick' && item.rating === 0) return null
  return (
    <div className='pointer-events-none absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-sm'>
      {item.flag === 'pick' ? (
        <Heart className='size-2.5 fill-current' />
      ) : null}
      {item.rating > 0 ? (
        <span className='flex items-center gap-0.5 font-medium tabular-nums'>
          <Star className='size-2.5 fill-current' />
          {item.rating}
        </span>
      ) : null}
    </div>
  )
}

const thumbnailFrame =
  'relative cursor-pointer overflow-hidden text-left outline-none'

const squareFrame =
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:transition-opacity after:duration-150 after:motion-reduce:transition-none aria-pressed:after:opacity-100 focus-visible:after:opacity-100'

function LibraryThumbnail({ item }: { item: AssetItem }) {
  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: in-memory object URL thumbnail */}
      <img
        alt=''
        width={item.width > 0 ? item.width : undefined}
        height={item.height > 0 ? item.height : undefined}
        className={cn(
          'absolute inset-0 size-full object-cover',
          item.flag === 'reject' && 'opacity-45 grayscale',
        )}
        decoding='async'
        loading='lazy'
        data-photo-id={item.id}
        src={item.thumbUrl}
      />
      <LibraryItemBadges item={item} />
    </>
  )
}

export function LibraryView({
  assets,
  importing,
  scale,
  aspectGrid,
  zoom,
  selectedId,
  onOpenPeriod,
  ascending,
  onSelect,
}: {
  assets: AssetItem[]
  importing: boolean
  scale: LibraryScale
  aspectGrid: boolean
  zoom: number
  selectedId: string | null
  onOpenPeriod: (cover: AssetItem) => void
  ascending: boolean
  onSelect: (id: string) => void
}) {
  const t = useTranslations('dashboard.assets')
  const format = useFormatter()
  const reducedMotion = useReducedMotion()
  const placement = {
    layout: importing && !reducedMotion ? 'position' : false,
    layoutDependency: assets.length,
    initial: importing
      ? {
          opacity: 0,
          scale: reducedMotion ? 1 : 0.97,
          y: reducedMotion ? 0 : 6,
        }
      : false,
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  } satisfies MotionProps

  const groups = useMemo(() => {
    if (scale === 'all') return []
    const periods =
      scale === 'years' ? groupPhotosByYear(assets) : groupPhotosByMonth(assets)
    if (ascending) periods.reverse()
    return periods.map(([period, items]) => ({
      period,
      cover: getPeriodCover(items, selectedId),
    }))
  }, [assets, scale, ascending, selectedId])

  return (
    <div
      className={cn(
        'flex min-h-full flex-col',
        scale === 'all' && !aspectGrid ? 'px-0 pb-10' : 'px-4 pb-12 sm:px-6',
      )}
    >
      <div className='flex-1'>
        {scale !== 'all' ? (
          <div
            className={cn(
              'mx-auto grid max-w-300',
              scale === 'years' ? 'gap-9' : 'gap-8',
            )}
          >
            {groups.map(({ period, cover }) => {
              if (!cover) return null
              const date = getAssetDate(cover)
              if (scale === 'months') {
                const label = format.dateTime(date, {
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                })
                const actionLabel = t('library-scale.open-month', {
                  period: label,
                })
                return (
                  <button
                    key={period}
                    type='button'
                    data-period={period}
                    className='group flex w-full min-w-0 cursor-pointer flex-col gap-2 text-left outline-none'
                    aria-label={actionLabel}
                    title={actionLabel}
                    onClick={() => onOpenPeriod(cover)}
                  >
                    <span className='text-xl font-bold tracking-tight sm:text-2xl'>
                      {label}
                    </span>
                    <span className='bg-muted/40 relative aspect-video w-full overflow-hidden rounded-xl group-focus-visible:ring-2 group-focus-visible:ring-sky-400'>
                      {/* biome-ignore lint/performance/noImgElement: full-size local photo for the large month cover */}
                      <img
                        alt={cover.name}
                        width={cover.width > 0 ? cover.width : undefined}
                        height={cover.height > 0 ? cover.height : undefined}
                        className='absolute inset-0 size-full object-cover'
                        loading='lazy'
                        decoding='async'
                        data-photo-id={cover.id}
                        src={cover.url}
                      />
                      <span className='absolute inset-x-0 top-0 bg-linear-to-b from-black/35 to-transparent px-3 pt-2 pb-10 text-base font-semibold text-white'>
                        {format.dateTime(date, {
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </span>
                    </span>
                  </button>
                )
              }
              const label = format.dateTime(date, {
                year: 'numeric',
                timeZone: 'UTC',
              })
              const actionLabel = t('library-scale.open-year', {
                period: label,
              })
              return (
                <button
                  className='bg-muted/40 focus-visible:ring-ring relative aspect-3/2 w-full cursor-pointer overflow-hidden rounded-[10px] text-left outline-none focus-visible:ring-2'
                  key={period}
                  data-period={period}
                  onClick={() => onOpenPeriod(cover)}
                  aria-label={actionLabel}
                  title={actionLabel}
                  type='button'
                >
                  {/* biome-ignore lint/performance/noImgElement: full-size local photo for the year cover */}
                  <img
                    alt=''
                    width={cover.width > 0 ? cover.width : undefined}
                    height={cover.height > 0 ? cover.height : undefined}
                    className='absolute inset-0 size-full object-cover'
                    decoding='async'
                    loading='lazy'
                    data-photo-id={cover.id}
                    src={cover.url}
                  />
                  <span className='absolute inset-x-0 top-0 bg-linear-to-b from-black/40 to-transparent px-4 pt-3 pb-12 text-xl font-semibold tracking-tight text-white sm:px-6 sm:pt-5 sm:pb-20 sm:text-[28px] sm:leading-8'>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
        ) : aspectGrid ? (
          <div
            className={cn(
              'grid items-stretch gap-x-4 gap-y-6 sm:gap-x-5 sm:gap-y-8',
              ASPECT_GRID_COLUMNS[zoom] ?? ASPECT_GRID_COLUMNS[3],
            )}
          >
            {assets.map((item) => {
              const isSelected = item.id === selectedId
              const width = item.width > 0 ? item.width : 4
              const height = item.height > 0 ? item.height : 3
              const isPortrait = height > width
              return (
                <motion.div
                  key={item.id}
                  {...placement}
                  data-photo-cell=''
                  className='@container flex items-center justify-center'
                >
                  <button
                    aria-pressed={isSelected}
                    className={cn(
                      'ring-offset-background max-w-full rounded-md transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-[#0a84ff] aria-pressed:ring-offset-2 motion-reduce:transition-none dark:ring-offset-[#1e1e1e]',
                      isPortrait ? 'h-[100cqi] w-auto' : 'h-auto w-full',
                      thumbnailFrame,
                    )}
                    data-asset-id={item.id}
                    title={item.name}
                    onClick={() => onSelect(item.id)}
                    style={{ aspectRatio: `${width} / ${height}` }}
                    aria-label={item.name}
                    type='button'
                  >
                    <LibraryThumbnail item={item} />
                  </button>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <div
            className={cn(
              'grid gap-0.5',
              SEAMLESS_GRID_COLUMNS[zoom] ?? SEAMLESS_GRID_COLUMNS[3],
            )}
          >
            {assets.map((item) => {
              const isSelected = item.id === selectedId
              return (
                <motion.button
                  key={item.id}
                  {...placement}
                  data-photo-cell=''
                  aria-pressed={isSelected}
                  className={cn(
                    'bg-muted/40 aspect-square w-full after:shadow-[inset_0_0_0_2px_#0a84ff,inset_0_0_0_3px_rgb(255_255_255/0.7)]',
                    thumbnailFrame,
                    squareFrame,
                  )}
                  data-asset-id={item.id}
                  title={item.name}
                  onClick={() => onSelect(item.id)}
                  aria-label={item.name}
                  type='button'
                >
                  <LibraryThumbnail item={item} />
                </motion.button>
              )
            })}
          </div>
        )}
      </div>

      {/* macOS Photos style centered footer summary at end of scroll */}
      <div className='mt-10 flex flex-col items-center justify-center gap-0.5 text-center'>
        <p className='text-sm font-semibold tabular-nums'>
          {t('photo-count', { count: assets.length })}
        </p>
        <p className='text-muted-foreground text-xs'>{t('library-synced')}</p>
      </div>
    </div>
  )
}
