'use client'

import 'mapbox-gl/dist/mapbox-gl.css'

import {
  CirclePause,
  CirclePlay,
  House,
  Map as MapIcon,
  Rotate3d,
} from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GeolocateControl,
  Layer,
  Map as MapboxMap,
  type MapRef,
  NavigationControl,
  Popup,
  Source,
} from 'react-map-gl/mapbox'
import { env } from '@/env'
import { LanguageToggle } from '@/features/language'
import { ThemeToggle } from '@/features/theme'
import { Link } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { useGalleryCatalog } from '../model/catalog'
import { useIsMobile } from '../model/viewport'

export function ExplorePage() {
  const status = useGalleryCatalog((state) => state.status)
  const load = useGalleryCatalog((state) => state.load)
  const photos = useGalleryCatalog((state) => state.photos)
  const { resolvedTheme } = useTheme()
  const isMobile = useIsMobile()
  const mapRef = useRef<MapRef>(null)
  const [isGlobe, setIsGlobe] = useState(true)
  const [isRotating, setIsRotating] = useState(false)
  const [popup, setPopup] = useState<{
    longitude: number
    latitude: number
    url: string
    title: string
  } | null>(null)

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!isRotating) return
    const timer = window.setInterval(() => {
      const map = mapRef.current?.getMap()
      if (!map) return
      map.setBearing(map.getBearing() + 0.3)
    }, 30)
    return () => window.clearInterval(timer)
  }, [isRotating])

  const geojson = useMemo(() => {
    const located = photos.filter(
      (photo) =>
        typeof photo.longitude === 'number' &&
        typeof photo.latitude === 'number',
    )
    return {
      type: 'FeatureCollection' as const,
      features: located.map((photo, index) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [photo.longitude, photo.latitude] as [number, number],
        },
        properties: {
          id: index,
          url: photo.url,
          title: photo.title,
          longitude: photo.longitude,
          latitude: photo.latitude,
        },
      })),
    }
  }, [photos])

  const count = Math.max(geojson.features.length - 1, 1)
  const token = env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN

  if (!token) {
    return (
      <div className='bg-background flex h-svh items-center justify-center'>
        <p className='text-muted-foreground'>Mapbox token is not configured.</p>
      </div>
    )
  }

  return (
    <div className='relative h-svh w-screen'>
      <div className='fixed bottom-4 left-1/2 z-49 h-16 -translate-x-1/2 md:top-0 md:right-12 md:bottom-auto md:left-auto md:mt-10 md:translate-x-0 xl:right-10'>
        <div className='flex items-center justify-center gap-4 rounded-full bg-white/20 px-6 py-3 shadow-lg backdrop-blur-md dark:bg-black/20'>
          <button
            className='cursor-pointer border-0 bg-transparent p-0 text-inherit'
            onClick={() => setIsGlobe((current) => !current)}
            type='button'
          >
            <Rotate3d
              absoluteStrokeWidth
              className={cn(isGlobe ? 'block' : 'hidden')}
              size={22}
              strokeWidth={2.25}
            />
            <MapIcon
              absoluteStrokeWidth
              className={cn(isGlobe ? 'hidden' : 'block')}
              size={22}
              strokeWidth={2.25}
            />
          </button>
          <button
            aria-label='Rotate map'
            className='cursor-pointer border-0 bg-transparent p-0 text-inherit'
            onClick={() => setIsRotating((current) => !current)}
            type='button'
          >
            {isRotating ? (
              <CirclePause absoluteStrokeWidth size={22} strokeWidth={2.25} />
            ) : (
              <CirclePlay absoluteStrokeWidth size={22} strokeWidth={2.25} />
            )}
          </button>
          <Link href='/'>
            <House absoluteStrokeWidth size={22} strokeWidth={2.25} />
          </Link>
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
      <MapboxMap
        initialViewState={{
          longitude: 116.38,
          latitude: 39.9,
          zoom: isMobile ? -1.5 : 2,
        }}
        maxZoom={isMobile ? 3 : undefined}
        minZoom={isMobile ? -2 : undefined}
        onLoad={() => {
          if (window.innerWidth >= 768) return
          const map = mapRef.current?.getMap()
          if (!map) return
          map.setMinZoom(-2)
          map.setMaxZoom(3)
          map.jumpTo({ center: [116.38, 39.9], zoom: -1.5 })
        }}
        interactiveLayerIds={['point', 'point-hitbox']}
        mapLib={mapboxgl}
        mapStyle={
          resolvedTheme === 'dark'
            ? 'mapbox://styles/sunguoqi/cm1xkp4hc000i01nthigphlmh'
            : 'mapbox://styles/sunguoqi/cm1xkfhra014901qr0td1a0mz'
        }
        mapboxAccessToken={token}
        onClick={(event) => {
          setIsRotating(false)
          const feature = event.features?.[0] as
            | {
                geometry?: { type?: string; coordinates?: number[] }
                properties?: { url?: unknown; title?: unknown }
              }
            | undefined
          const coordinates = feature?.geometry?.coordinates
          const url = feature?.properties?.url
          if (
            feature?.geometry?.type !== 'Point' ||
            !coordinates ||
            typeof url !== 'string'
          ) {
            setPopup(null)
            return
          }
          setPopup({
            longitude: coordinates[0] ?? 0,
            latitude: coordinates[1] ?? 0,
            url,
            title: String(feature.properties?.title ?? ''),
          })
        }}
        projection={{ name: isGlobe ? 'globe' : 'mercator' }}
        ref={mapRef}
        style={{ width: '100vw', height: '100vh' }}
      >
        {status === 'ready' ? (
          <Source data={geojson} type='geojson'>
            <Layer
              id='point-hitbox'
              paint={{
                'circle-radius': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  0,
                  10,
                  22,
                  30,
                ],
                'circle-opacity': 0,
              }}
              type='circle'
            />
            <Layer
              id='point-glow'
              paint={{
                'circle-radius': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  0,
                  5,
                  22,
                  20,
                ],
                'circle-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'id'],
                  0,
                  '#FF9900',
                  count,
                  '#00FFFF',
                ],
                'circle-opacity': 0.4,
                'circle-blur': 1,
              }}
              type='circle'
            />
            <Layer
              id='point'
              paint={{
                'circle-radius': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  0,
                  3,
                  22,
                  12,
                ],
                'circle-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'id'],
                  0,
                  '#FF6600',
                  count,
                  '#00CCFF',
                ],
                'circle-opacity': 0.8,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#FFFFFF',
              }}
              type='circle'
            />
          </Source>
        ) : null}
        {popup ? (
          <Popup
            anchor='bottom'
            closeOnClick={false}
            latitude={popup.latitude}
            longitude={popup.longitude}
            offset={[0, -15]}
            onClose={() => setPopup(null)}
          >
            <div className='rounded-md p-2 dark:bg-[#333333]'>
              {/* biome-ignore lint/performance/noImgElement: offline library photos are object URLs */}
              <img
                alt={popup.title}
                className='max-h-40 max-w-60'
                src={popup.url}
              />
            </div>
          </Popup>
        ) : null}
        <NavigationControl
          position='bottom-right'
          style={{ marginBottom: '80px', marginRight: '50px' }}
        />
        <GeolocateControl
          position='bottom-right'
          style={{ marginRight: '50px' }}
        />
      </MapboxMap>
    </div>
  )
}
