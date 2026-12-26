'use client'

import 'mapbox-gl/dist/mapbox-gl.css'

import { Aperture, Ellipsis, Telescope, Timer } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import type { ReactNode } from 'react'
import { Map as MapGL, Marker } from 'react-map-gl/mapbox'
import { env } from '@/env'
import { cn } from '@/shared/lib/cn'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'
import {
  formatExifDateTime,
  formatExposureTime,
  formatLatitude,
  formatLongitude,
} from '../model/format'
import type { PublicPhoto } from '../model/photos'
import { useIsMobile } from '../model/viewport'

const starPath =
  'M62.799,23.737c-0.47-1.399-1.681-2.419-3.139-2.642l-16.969-2.593L35.069,2.265 C34.419,0.881,33.03,0,31.504,0c-1.527,0-2.915,0.881-3.565,2.265l-7.623,16.238L3.347,21.096c-1.458,0.223-2.669,1.242-3.138,2.642 c-0.469,1.4-0.115,2.942,0.916,4l12.392,12.707l-2.935,17.977c-0.242,1.488,0.389,2.984,1.62,3.854 c1.23,0.87,2.854,0.958,4.177,0.228l15.126-8.365l15.126,8.365c0.597,0.33,1.254,0.492,1.908,0.492c0.796,0,1.592-0.242,2.269-0.72 c1.231-0.869,1.861-2.365,1.619-3.854l-2.935-17.977l12.393-12.707C62.914,26.68,63.268,25.138,62.799,23.737z'

const infoClass =
  'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-0 bg-transparent px-4 py-2 text-inherit hover:bg-gray-100 dark:hover:bg-[rgba(36,36,36,0.6)]/60'

export function PhotoHoverOverlay({
  title,
  description,
  isPortrait,
}: {
  title?: string
  description?: string
  isPortrait: boolean
}) {
  return (
    <div className='pointer-events-none absolute inset-0 overflow-hidden rounded-lg'>
      <div className='absolute inset-x-0 bottom-0 h-0 bg-linear-to-t from-black/80 from-0% to-transparent to-30% transition-all duration-500 ease-out group-hover:h-full'>
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 p-6 text-white',
            isPortrait && 'flex flex-col justify-end',
          )}
        >
          {title ? (
            <h3 className='mb-2 translate-y-8 transform text-xl font-semibold opacity-0 transition-all duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100'>
              {title}
            </h3>
          ) : null}
          {description ? (
            <p className='translate-y-8 transform text-sm leading-relaxed text-gray-200 opacity-0 transition-all duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100'>
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function InfoItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={infoClass}>
      <div className='text-muted-foreground text-xs md:text-sm'>{title}</div>
      <div className='text-sm md:text-base'>{children}</div>
    </div>
  )
}

export function PhotoRating({
  rating,
  setRating,
}: {
  rating: number
  setRating: (rating: number) => void
}) {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const active = isDark ? '#ffd700' : '#ff9500'
  const inactive = isDark ? '#3f3f46' : '#d4d4d8'

  return (
    <div
      className='flex w-full max-w-37.5 min-w-30 shrink-0 gap-1'
      role='radiogroup'
    >
      {Array.from({ length: 5 }, (_, index) => {
        const value = index + 1
        return (
          <button
            aria-label={String(value)}
            className='h-6 flex-1 cursor-pointer border-0 bg-transparent p-0'
            key={value}
            onClick={() => setRating(value)}
            type='button'
          >
            <svg aria-hidden='true' className='size-full' viewBox='0 0 63 63'>
              <path d={starPath} fill={value <= rating ? active : inactive} />
            </svg>
          </button>
        )
      })}
    </div>
  )
}

function IsoIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden='true'
      className={className}
      fill='none'
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
    >
      <path
        d='M17 5H7C4.79086 5 3 6.79086 3 9V15C3 17.2091 4.79086 19 7 19H17C19.2091 19 21 17.2091 21 15V9C21 6.79086 19.2091 5 17 5Z'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M7.2 15V9.4h1.35c1.15 0 1.85.62 1.85 1.52 0 .9-.7 1.52-1.85 1.52H8.15V15H7.2Zm.95-3.28h.38c.62 0 .98-.3.98-.78s-.36-.76-.98-.76h-.38v1.54ZM11.15 15V9.4h2.55v.82h-1.6v1.48h1.45v.8h-1.45V15h-1ZM14.35 15l1.55-5.6h1.05L18.5 15h-1.02l-.28-1.12h-1.55L15.37 15h-1.02Zm1.55-1.9h1.05l-.5-2.02h-.04l-.51 2.02Z'
        fill='currentColor'
      />
    </svg>
  )
}

function ExifTrigger({ photo }: { photo: PublicPhoto }) {
  return (
    <span className='flex gap-4'>
      <span className='flex items-center gap-1'>
        <Telescope size={18} strokeWidth={2} />
        {photo.focalLength35mm ? `${photo.focalLength35mm}mm` : 'unknown'}
      </span>
      <span className='flex items-center gap-1'>
        <Aperture size={18} strokeWidth={2} />
        {photo.fNumber ? `ƒ/${photo.fNumber}` : 'unknown'}
      </span>
      <span className='flex items-center gap-1'>
        <Timer absoluteStrokeWidth size={18} strokeWidth={2.2} />
        {photo.exposureTime
          ? formatExposureTime(photo.exposureTime)
          : 'unknown'}
      </span>
      <span className='flex items-center gap-1'>
        <IsoIcon className='size-6' />
        {photo.iso?.toString() ?? 'unknown'}
      </span>
    </span>
  )
}

function ExifCard({
  title,
  value,
  icon,
}: {
  title: string
  value: string
  icon: ReactNode
}) {
  return (
    <div className='flex items-center justify-center'>
      <div className='flex w-40 flex-1 flex-col justify-between rounded-2xl border border-gray-200 bg-white p-2 text-sm md:w-36 dark:border-gray-800 dark:bg-black'>
        <div className='flex flex-col items-start gap-2 p-2'>
          <div className='text-xs text-gray-500 dark:text-gray-400'>
            {title}
          </div>
          <div className='text-2xl font-medium'>{value}</div>
        </div>
        <div className='flex items-center justify-end p-2'>{icon}</div>
      </div>
    </div>
  )
}

function ExifContent({ photo }: { photo: PublicPhoto }) {
  const t = useTranslations('photo')
  return (
    <div className='grid w-full grid-cols-2 gap-4'>
      <ExifCard
        icon={<Telescope className='size-7' />}
        title={t('focal-length')}
        value={photo.focalLength35mm ? `${photo.focalLength35mm}mm` : 'unknown'}
      />
      <ExifCard
        icon={<Aperture className='size-7' />}
        title={t('aperture')}
        value={photo.fNumber ? `ƒ/${photo.fNumber}` : 'unknown'}
      />
      <ExifCard
        icon={<Timer className='size-7' />}
        title={t('exposure-time')}
        value={
          photo.exposureTime
            ? formatExposureTime(photo.exposureTime)
            : 'unknown'
        }
      />
      <ExifCard
        icon={<IsoIcon className='size-8' />}
        title='ISO'
        value={photo.iso?.toString() ?? 'unknown'}
      />
    </div>
  )
}

function DetailPanel({
  title,
  trigger,
  children,
}: {
  title: string
  trigger: ReactNode
  children: ReactNode
}) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger className={infoClass}>{trigger}</SheetTrigger>
        <SheetContent
          className='max-h-[60vh] overflow-y-auto rounded-t-2xl p-4'
          side='bottom'
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          {children}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover>
      <PopoverTrigger className={infoClass}>{trigger}</PopoverTrigger>
      <PopoverContent className='bg-popover w-auto max-w-[90vw] border-none p-4'>
        {children}
      </PopoverContent>
    </Popover>
  )
}

function PhotoExif({ photo }: { photo: PublicPhoto }) {
  const t = useTranslations('photo')
  return (
    <DetailPanel
      title={t('exif-info')}
      trigger={
        <>
          <span className='text-muted-foreground text-xs md:text-sm'>
            {t('exif-info')}
          </span>
          <span className='text-sm md:text-base'>
            <ExifTrigger photo={photo} />
          </span>
        </>
      }
    >
      <ExifContent photo={photo} />
    </DetailPanel>
  )
}

function placeName(photo: PublicPhoto) {
  if (photo.city && photo.region && photo.country) {
    return `${photo.city} , ${photo.region} , ${photo.country}`
  }
  return null
}

function LocationContent({ photo }: { photo: PublicPhoto }) {
  const t = useTranslations('photo')
  const { resolvedTheme } = useTheme()
  const named = photo.city && photo.region
  const token = env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
  const hasGps =
    typeof photo.latitude === 'number' && typeof photo.longitude === 'number'

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col items-center space-y-2'>
        <p className='max-w-60 overflow-hidden text-center text-lg font-medium text-ellipsis whitespace-nowrap'>
          {named
            ? `${photo.city} , ${photo.region}`
            : t('location-not-available')}
        </p>
        {photo.fullAddress ? (
          <p className='max-w-60 text-center text-xs text-gray-500 dark:text-gray-400'>
            {photo.fullAddress}
          </p>
        ) : null}
        {hasGps && token ? (
          <MapGL
            initialViewState={{
              latitude: photo.latitude,
              longitude: photo.longitude,
              zoom: 14,
            }}
            mapLib={mapboxgl}
            mapStyle={
              resolvedTheme === 'dark'
                ? 'mapbox://styles/mapbox/dark-v11'
                : 'mapbox://styles/mapbox/navigation-day-v1'
            }
            mapboxAccessToken={token}
            style={{ width: '100%', height: '100px' }}
          >
            <Marker
              latitude={photo.latitude ?? 0}
              longitude={photo.longitude ?? 0}
            />
          </MapGL>
        ) : null}
      </div>
      <div className='grid grid-cols-2 gap-4'>
        <CoordinateCard
          label={t('latitude')}
          value={formatLatitude(photo.latitude ?? 0)}
        />
        <CoordinateCard
          label={t('longitude')}
          value={formatLongitude(photo.longitude ?? 0)}
        />
        {typeof photo.gpsAltitude === 'number' ? (
          <CoordinateCard
            label={t('altitude')}
            value={`${photo.gpsAltitude} m`}
          />
        ) : null}
      </div>
    </div>
  )
}

function CoordinateCard({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-center justify-center'>
      <div className='flex w-40 flex-1 flex-col justify-between rounded-2xl border border-gray-200 bg-white p-2 text-sm md:w-36 dark:border-gray-800 dark:bg-black'>
        <div className='flex flex-col items-start gap-2 p-2'>
          <div className='text-xs text-gray-500 dark:text-gray-400'>
            {label}
          </div>
          <div className='text-lg font-medium'>{value}</div>
        </div>
      </div>
    </div>
  )
}

function PhotoLocation({ photo }: { photo: PublicPhoto }) {
  const t = useTranslations('photo')
  return (
    <DetailPanel
      title={t('location')}
      trigger={
        <>
          <span className='text-muted-foreground text-xs md:text-sm'>
            {t('location')}
          </span>
          <span className='max-w-100 overflow-x-hidden pl-1 text-center text-sm text-ellipsis whitespace-nowrap md:text-base'>
            {placeName(photo) ?? t('location-not-available')}
          </span>
        </>
      }
    >
      <LocationContent photo={photo} />
    </DetailPanel>
  )
}

function PhotoInfoMore({ photo }: { photo: PublicPhoto }) {
  const t = useTranslations('photo')
  return (
    <DetailPanel
      title={t('details')}
      trigger={
        <>
          <span className='text-muted-foreground text-xs md:text-sm'>
            &emsp;
          </span>
          <Ellipsis className='size-6' />
        </>
      }
    >
      <div className='flex w-auto flex-col gap-4'>
        <LocationContent photo={photo} />
        <ExifContent photo={photo} />
      </div>
    </DetailPanel>
  )
}

export function FeedPhotoInfo({
  photo,
  tempRating,
  onRatingChange,
}: {
  photo: PublicPhoto
  tempRating?: number
  onRatingChange: (rating: number) => void
}) {
  const t = useTranslations('photo')
  const isMobile = useIsMobile()
  const taken = photo.dateTimeOriginal
    ? formatExifDateTime(photo.dateTimeOriginal)?.toLocaleString()
    : null
  const textClass = isMobile
    ? 'whitespace-nowrap text-xs uppercase'
    : 'whitespace-nowrap uppercase'
  const timeClass = isMobile ? 'whitespace-nowrap text-xs' : 'whitespace-nowrap'

  const row = (
    <>
      <InfoItem title={t('rating')}>
        <PhotoRating
          rating={tempRating || photo.rating || 0}
          setRating={onRatingChange}
        />
      </InfoItem>
      <PhotoExif photo={photo} />
      <InfoItem title={t('camera')}>
        <div className={textClass}>{photo.model ?? t('unknown')}</div>
      </InfoItem>
      {photo.lensModel ? (
        <InfoItem title={t('lens-model')}>
          <div className={textClass}>{photo.lensModel}</div>
        </InfoItem>
      ) : null}
      <PhotoLocation photo={photo} />
      <InfoItem title={t('time')}>
        <div className={timeClass}>{taken ?? t('unknown')}</div>
      </InfoItem>
    </>
  )

  if (isMobile) {
    return (
      <div className='flex w-full items-center justify-between gap-2 px-2'>
        <div className='scrollbar-hide flex flex-1 items-center gap-3 overflow-x-auto'>
          {row}
        </div>
        <PhotoInfoMore photo={photo} />
      </div>
    )
  }

  return (
    <div className='relative flex w-full items-center justify-center gap-6'>
      <div className='scrollbar-hide flex items-center gap-6 overflow-x-auto'>
        {row}
      </div>
      <PhotoInfoMore photo={photo} />
    </div>
  )
}
