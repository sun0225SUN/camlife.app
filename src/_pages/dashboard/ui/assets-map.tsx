'use client'

import 'mapbox-gl/dist/mapbox-gl.css'

import { Globe, Map as MapIcon, MapPin } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Map as MapboxMap,
  type MapRef,
  Marker,
  NavigationControl,
} from 'react-map-gl/mapbox'
import { env } from '@/env'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { frostedHover, frostedPanel, frostedPill } from '@/shared/ui/frosted'
import type { AssetItem } from '../model/asset-loader'

const MAP_STYLE_DARK = 'mapbox://styles/sunguoqi/cm1xkp4hc000i01nthigphlmh'
const MAP_STYLE_LIGHT = 'mapbox://styles/sunguoqi/cm1xkfhra014901qr0td1a0mz'

interface GeotaggedAsset extends AssetItem {
  exif: AssetItem['exif'] & {
    latitude: number
    longitude: number
  }
}

function isGeotagged(asset: AssetItem): asset is GeotaggedAsset {
  return (
    typeof asset.exif.latitude === 'number' &&
    typeof asset.exif.longitude === 'number'
  )
}

export function AssetsMap({
  assets,
  selectedId,
  onSelectAsset,
}: {
  assets: AssetItem[]
  selectedId: string | null
  onSelectAsset: (id: string | null) => void
}) {
  const t = useTranslations('dashboard.assets.map')
  const { resolvedTheme } = useTheme()
  const mapRef = useRef<MapRef>(null)
  const [isGlobe, setIsGlobe] = useState(false)
  const accessToken = env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN

  const geotagged = useMemo(() => assets.filter(isGeotagged), [assets])

  const initialViewState = useMemo(() => {
    const first = geotagged[0]
    if (first) {
      return {
        longitude: first.exif.longitude,
        latitude: first.exif.latitude,
        zoom: 10,
      }
    }
    return {
      longitude: 104.1954,
      latitude: 35.8617,
      zoom: 2.5,
    }
  }, [geotagged])

  useEffect(() => {
    if (!selectedId || !mapRef.current) return
    const selected = geotagged.find((item) => item.id === selectedId)
    if (!selected) return

    mapRef.current.flyTo({
      center: [selected.exif.longitude, selected.exif.latitude],
      zoom: Math.max(mapRef.current.getZoom(), 11),
      duration: 700,
    })
  }, [selectedId, geotagged])

  if (!accessToken) {
    return (
      <div className='border-border bg-card/40 flex h-full min-h-96 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-8 text-center'>
        <div className='bg-muted flex size-12 items-center justify-center rounded-xl'>
          <MapIcon className='text-muted-foreground size-6' />
        </div>
        <div className='flex max-w-md flex-col gap-1'>
          <h3 className='text-base font-semibold'>
            {t('token-missing-title')}
          </h3>
          <p className='text-muted-foreground text-sm'>
            {t('token-missing-description')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className='relative h-full w-full overflow-hidden [&_.mapboxgl-ctrl-bottom-left]:mb-7 [&_.mapboxgl-ctrl-bottom-right]:mb-7'>
      <MapboxMap
        initialViewState={initialViewState}
        mapLib={mapboxgl}
        mapStyle={resolvedTheme === 'dark' ? MAP_STYLE_DARK : MAP_STYLE_LIGHT}
        mapboxAccessToken={accessToken}
        onClick={() => onSelectAsset(null)}
        projection={{ name: isGlobe ? 'globe' : 'mercator' }}
        ref={mapRef}
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position='bottom-right' />

        {geotagged.map((item) => {
          const isSelected = item.id === selectedId
          return (
            <Marker
              anchor='bottom'
              key={item.id}
              latitude={item.exif.latitude}
              longitude={item.exif.longitude}
              onClick={(event) => {
                event.originalEvent.stopPropagation()
                onSelectAsset(item.id)
              }}
            >
              <button
                aria-label={item.name}
                title={item.name}
                className={cn(
                  'group bg-background relative flex size-11 cursor-pointer items-center justify-center overflow-hidden rounded-lg p-0.5 shadow-lg transition-transform hover:scale-110',
                  isSelected
                    ? 'ring-foreground scale-110 ring-2'
                    : 'ring-border ring-1',
                )}
                type='button'
              >
                {/* biome-ignore lint/performance/noImgElement: in-memory object URL map pin */}
                <img
                  alt={item.name}
                  className='size-full rounded-[6px] object-cover'
                  decoding='async'
                  src={item.thumbUrl}
                />
              </button>
            </Marker>
          )
        })}
      </MapboxMap>

      <div className='pointer-events-none absolute top-16 left-3 flex items-center gap-2'>
        <Badge
          className={cn(frostedPill, 'pointer-events-auto')}
          variant='secondary'
        >
          <MapPin data-icon='inline-start' />
          {t('geotagged-count', {
            geotagged: geotagged.length,
            total: assets.length,
          })}
        </Badge>
      </div>

      <div className='absolute top-16 right-3'>
        <Button
          aria-label={t('toggle-projection')}
          className={cn(frostedPill, frostedHover, 'cursor-pointer')}
          onClick={() => setIsGlobe((prev) => !prev)}
          size='icon-sm'
          title={t('toggle-projection')}
          type='button'
          variant='ghost'
        >
          <Globe />
        </Button>
      </div>

      {assets.length > 0 && geotagged.length === 0 ? (
        <div className='pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4'>
          <div
            className={cn(
              frostedPanel,
              'text-muted-foreground px-3 py-2 text-xs',
            )}
          >
            {t('no-gps')}
          </div>
        </div>
      ) : null}
    </div>
  )
}
