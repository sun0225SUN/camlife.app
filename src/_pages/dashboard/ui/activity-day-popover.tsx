'use client'

import { ImageLightbox } from '@camlife/image-lightbox'
import Image from 'next/image'
import { cloneElement, type ReactElement, useState } from 'react'
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/shared/ui/popover'

export type ActivityDayPhoto = {
  id: string
  src: string
  fullSrc: string
  title: string
}

export function ActivityDayPopover({
  label,
  photos,
  children,
}: {
  label: string
  photos: readonly ActivityDayPhoto[]
  children: ReactElement<{ title?: string }>
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const openPhoto = photos.find((photo) => photo.id === openId)
  return (
    <Popover>
      <PopoverTrigger render={cloneElement(children, { title: undefined })} />
      <PopoverContent className='w-60'>
        <PopoverHeader>
          <PopoverTitle>{label}</PopoverTitle>
        </PopoverHeader>
        <div className='grid max-h-64 grid-cols-3 gap-1 overflow-y-auto'>
          {photos.map((photo) => (
            <button
              className='cursor-pointer'
              key={photo.id}
              onClick={() => setOpenId(photo.id)}
              type='button'
            >
              <DayThumb photo={photo} />
            </button>
          ))}
        </div>
      </PopoverContent>
      {openPhoto ? (
        <ImageLightbox
          index={0}
          onClose={() => setOpenId(null)}
          onIndexChange={() => undefined}
          slides={[
            {
              alt: openPhoto.title,
              src: openPhoto.src,
              fullSrc:
                openPhoto.fullSrc !== openPhoto.src
                  ? openPhoto.fullSrc
                  : undefined,
            },
          ]}
        />
      ) : null}
    </Popover>
  )
}

function DayThumb({ photo }: { photo: ActivityDayPhoto }) {
  const className = 'aspect-square w-full rounded-sm object-cover'
  if (photo.src.startsWith('blob:')) {
    return (
      // Local imports preview from a blob URL, which next/image cannot load.
      // biome-ignore lint/performance/noImgElement: blob previews have no remote optimizer path
      <img alt={photo.title} className={className} src={photo.src} />
    )
  }
  return (
    <Image
      alt={photo.title}
      className={className}
      height={80}
      src={photo.src}
      unoptimized
      width={80}
    />
  )
}
