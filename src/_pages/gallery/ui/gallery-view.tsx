'use client'

import { ImageLightbox } from '@camlife/image-lightbox'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { LoadingDots } from '@/shared/ui/loading-dots'
import { useImageDisplaySize } from '../model/display-size'
import { type GalleryLayout, useGalleryLayout } from '../model/layout'
import type { PublicPhoto } from '../model/photos'
import { galleryPageSize, nextGalleryPageCount } from '../model/scroll-page'
import { FeedPhotoInfo, PhotoHoverOverlay } from './photo-info'

const gridSizes =
  '(min-width: 1536px) 14vw, (min-width: 1280px) 16vw, (min-width: 1024px) 22vw, (min-width: 768px) 30vw, (min-width: 640px) 46vw, 100vw'
const waterfallSizes = '(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 46vw'
const feedSizes =
  '(min-width: 1280px) calc(100vw - 384px), (min-width: 768px) calc(100vw - 96px), 100vw'

export function GalleryView({
  photos,
  status,
}: {
  photos: PublicPhoto[]
  status: 'idle' | 'loading' | 'ready' | 'error'
}) {
  const t = useTranslations('gallery')
  const tPhoto = useTranslations('photo')
  const layout = useGalleryLayout((state) => state.layout)
  const [tempRatings, setTempRatings] = useState<Record<string, number>>({})
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const openPhoto = openIndex === null ? undefined : photos[openIndex]
  const [isLayoutChanging, setIsLayoutChanging] = useState(false)
  const [showLayoutContent, setShowLayoutContent] = useState(true)
  const previousLayout = useRef(layout)
  const catalogKey = photos.map((photo) => photo.id).join('\0')
  const [page, setPage] = useState({ key: catalogKey, count: galleryPageSize })
  const [isFetching, setIsFetching] = useState(false)
  const [inView, setInView] = useState(false)
  const sentinelObserver = useRef<IntersectionObserver | null>(null)
  if (page.key !== catalogKey) {
    setPage({ key: catalogKey, count: galleryPageSize })
  }
  const visibleCount = page.key === catalogKey ? page.count : galleryPageSize
  const visiblePhotos = photos.slice(0, visibleCount)
  const hasNextPage = visibleCount < photos.length

  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    sentinelObserver.current?.disconnect()
    sentinelObserver.current = null
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        const next = entry?.isIntersecting ?? false
        setInView((current) => (current === next ? current : next))
      },
      { rootMargin: '200px', threshold: 0 },
    )
    observer.observe(node)
    sentinelObserver.current = observer
  }, [])

  useEffect(() => {
    if (previousLayout.current === layout) return
    previousLayout.current = layout
    setIsLayoutChanging(true)
    setShowLayoutContent(false)
    const timer = setTimeout(() => {
      setShowLayoutContent(true)
      setIsLayoutChanging(false)
    }, 500)
    return () => clearTimeout(timer)
  }, [layout])

  useEffect(() => {
    if (!inView || !hasNextPage || isFetching) return
    setIsFetching(true)
    setPage((current) => ({
      key: catalogKey,
      count: nextGalleryPageCount(
        current.key === catalogKey ? current.count : galleryPageSize,
        photos.length,
      ),
    }))
  }, [catalogKey, hasNextPage, inView, isFetching, photos.length])

  useEffect(() => {
    if (!isFetching) return
    const timer = window.setTimeout(() => setIsFetching(false), 500)
    return () => window.clearTimeout(timer)
  }, [isFetching])

  if (status === 'idle' || status === 'loading') {
    return (
      <div className='flex h-[60vh] w-full items-center justify-center'>
        <LoadingDots label={t('loading')} />
      </div>
    )
  }

  if (photos.length === 0) {
    return (
      <div className='flex h-[60vh] w-full items-center justify-center'>
        <p>{t('no-photos-found')}</p>
      </div>
    )
  }

  if (isLayoutChanging && !showLayoutContent) {
    return (
      <div className='flex h-[60vh] w-full items-center justify-center'>
        <LoadingDots label={t('loading')} />
      </div>
    )
  }

  return (
    <>
      <div
        className={cn(
          'w-full',
          layout === 'grid' && [
            'grid grid-cols-1 gap-3 px-2 py-2',
            'sm:grid-cols-2 sm:gap-4 sm:px-3 sm:py-3',
            'md:grid-cols-3 md:gap-5 md:px-6 md:py-6',
            'lg:grid-cols-4 lg:gap-6',
            'xl:grid-cols-5 xl:gap-7 xl:px-48',
            '2xl:grid-cols-6 2xl:gap-8',
          ],
          layout === 'waterfall' && [
            'columns-2 gap-3 px-3 pt-4 pb-3',
            'sm:px-4 sm:pb-4',
            'md:columns-3 md:gap-4 md:px-12 md:pb-12',
            'lg:columns-4',
            'xl:px-48 xl:pb-48',
          ],
          layout === 'feed' && [
            'flex flex-col items-center gap-8 px-3 pt-4 pb-3',
            'sm:px-4 sm:pb-4',
            'md:gap-20 md:px-12 md:pb-12',
            'xl:px-48 xl:pb-48',
          ],
        )}
      >
        {visiblePhotos.map((photo, index) => (
          <PhotoTile
            eager={index === 0}
            key={photo.id}
            layout={layout}
            onOpen={() => setOpenIndex(index)}
            onRatingChange={(rating) =>
              setTempRatings((current) => ({ ...current, [photo.id]: rating }))
            }
            photo={photo}
            tempRating={tempRatings[photo.id]}
          />
        ))}
      </div>
      {isFetching && hasNextPage ? (
        <div className='flex justify-center py-4'>
          <LoadingDots label={t('loading')} />
        </div>
      ) : null}
      {!hasNextPage ? (
        <p className='mb-5 flex justify-center text-sm text-gray-500 dark:text-gray-400'>
          {tPhoto('all-photos-displayed', { count: photos.length })}
        </p>
      ) : null}
      <div aria-hidden='true' className='h-32 w-full' ref={sentinelRef} />
      {openPhoto ? (
        <ImageLightbox
          footer={
            <FeedPhotoInfo
              onRatingChange={(rating) =>
                setTempRatings((current) => ({
                  ...current,
                  [openPhoto.id]: rating,
                }))
              }
              photo={openPhoto}
              tempRating={tempRatings[openPhoto.id]}
            />
          }
          index={openIndex ?? 0}
          onClose={() => setOpenIndex(null)}
          onIndexChange={setOpenIndex}
          slides={visiblePhotos.map((photo) => ({
            alt: photo.title || 'Photo',
            src: photo.compressedUrl ?? photo.url,
            fullSrc:
              photo.compressedUrl && photo.compressedUrl !== photo.url
                ? photo.url
                : undefined,
          }))}
        />
      ) : null}
    </>
  )
}

function PhotoTile({
  photo,
  layout,
  tempRating,
  eager,
  onRatingChange,
  onOpen,
}: {
  photo: PublicPhoto
  layout: GalleryLayout
  tempRating?: number
  eager: boolean
  onRatingChange: (rating: number) => void
  onOpen: () => void
}) {
  const isPortrait = photo.height > photo.width
  if (layout === 'feed') {
    return (
      <FeedTile
        eager={eager}
        isPortrait={isPortrait}
        onOpen={onOpen}
        onRatingChange={onRatingChange}
        photo={photo}
        tempRating={tempRating}
      />
    )
  }

  if (layout === 'waterfall') {
    return (
      <div className='animate-in fade-in-0 slide-in-from-bottom-2 mb-3 break-inside-avoid duration-500 md:mb-4'>
        <button
          className='group relative block w-full cursor-pointer overflow-hidden rounded-lg border-0 bg-transparent p-0 text-left shadow-md transition-all duration-300 hover:shadow-lg md:shadow-lg md:hover:shadow-xl'
          onClick={onOpen}
          type='button'
        >
          <PhotoImage
            alt={photo.title}
            className='h-auto w-full object-cover transition-transform duration-300 group-hover:scale-105'
            eager={eager}
            photo={photo}
            sizes={waterfallSizes}
          />
          <PhotoHoverOverlay
            description={photo.description}
            isPortrait={isPortrait}
            title={photo.title}
          />
        </button>
      </div>
    )
  }

  return (
    <div className='animate-in fade-in-0 slide-in-from-bottom-2 grid-item-responsive grid-item-smooth aspect-square w-full duration-500'>
      <button
        className='group relative h-full w-full cursor-pointer overflow-hidden rounded-lg border-0 bg-gray-100 p-0 text-left shadow-md transition-all duration-300 ease-out hover:shadow-xl md:shadow-lg md:hover:shadow-2xl dark:bg-gray-800'
        onClick={onOpen}
        type='button'
      >
        <PhotoImage
          alt={photo.title}
          className='object-cover transition-all duration-300 ease-out group-hover:scale-105'
          eager={eager}
          fill
          photo={photo}
          sizes={gridSizes}
        />
        <PhotoHoverOverlay
          description={photo.description}
          isPortrait={isPortrait}
          title={photo.title}
        />
      </button>
    </div>
  )
}

function FeedTile({
  photo,
  isPortrait,
  tempRating,
  eager,
  onRatingChange,
  onOpen,
}: {
  photo: PublicPhoto
  isPortrait: boolean
  tempRating?: number
  eager: boolean
  onRatingChange: (rating: number) => void
  onOpen: () => void
}) {
  const displaySize = useImageDisplaySize({
    width: photo.width || 1200,
    height: photo.height || 900,
  })

  return (
    <div className='animate-in fade-in-0 slide-in-from-bottom-4 relative flex max-w-full cursor-pointer flex-col items-center justify-center gap-6 px-2 duration-700 md:gap-10 md:px-0'>
      <button
        className='group relative max-w-full cursor-pointer rounded-lg border-0 bg-transparent p-0'
        onClick={onOpen}
        style={{ width: displaySize.width, height: displaySize.height }}
        type='button'
      >
        <PhotoImage
          alt={photo.title}
          className='rounded-lg object-cover shadow-2xl'
          eager={eager}
          fill
          photo={photo}
          sizes={feedSizes}
        />
        <PhotoHoverOverlay
          description={photo.description}
          isPortrait={isPortrait}
          title={photo.title}
        />
      </button>
      <FeedPhotoInfo
        onRatingChange={onRatingChange}
        photo={photo}
        tempRating={tempRating}
      />
    </div>
  )
}

function PhotoImage({
  photo,
  alt,
  className,
  sizes,
  fill = false,
  eager = false,
}: {
  photo: PublicPhoto
  alt: string
  className: string
  sizes: string
  fill?: boolean
  eager?: boolean
}) {
  const src = photo.compressedUrl ?? photo.url
  const blurDataURL = photo.blurDataUrl
  const shared = {
    alt,
    className,
    draggable: false as const,
    fetchPriority: eager ? ('high' as const) : undefined,
    loading: eager ? ('eager' as const) : ('lazy' as const),
    placeholder: blurDataURL ? ('blur' as const) : ('empty' as const),
    blurDataURL,
    sizes,
    src,
  }
  if (fill) return <Image {...shared} fill />
  return <Image {...shared} height={photo.height} width={photo.width} />
}
