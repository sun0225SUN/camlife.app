'use client'

import {
  Check,
  GalleryThumbnails,
  Globe,
  LayoutGrid,
  LayoutPanelLeft,
  Map as MapIcon,
  Moon,
  Sun,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLanguageToggle } from '@/features/language'
import type { SocialProviderName } from '@/shared/auth/providers'
import { Link, usePathname, useRouter } from '@/shared/i18n/navigation'
import { routing } from '@/shared/i18n/routing'
import { cn } from '@/shared/lib/cn'
import { CamlifeLogoIcon } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { type GalleryLayout, useGalleryLayout } from '../model/layout'
import { useIsMobile, useScroll } from '../model/viewport'
import { GalleryAccountButton } from './gallery-account'

const githubUrl = 'https://github.com/sun0225SUN/camlife.app'

const tabs = [
  { path: '/', label: 'essential' },
  { path: '/recent', label: 'recent' },
  { path: '/shuffle', label: 'shuffle' },
  { path: '/nearby', label: 'nearby' },
  { path: '/faraway', label: 'faraway' },
] as const

export function GalleryChrome({
  providers,
}: {
  providers: SocialProviderName[]
}) {
  return (
    <>
      <div className='mt-8 flex w-full items-center justify-center px-4 md:mt-12 md:justify-between md:px-12 xl:px-48'>
        <Link
          className='flex h-16 items-center gap-2 text-4xl font-bold'
          href='/'
        >
          <CamlifeLogoIcon className='size-8 cursor-pointer transition-all duration-300 hover:scale-105 hover:rotate-45 md:size-10' />
          <span className='font-logo shrink-0 tracking-wide'>CamLife</span>
        </Link>
        <GalleryToolbar providers={providers} />
      </div>
      <GalleryTabs />
    </>
  )
}

function GalleryToolbar({ providers }: { providers: SocialProviderName[] }) {
  const isScrolled = useScroll(48)
  const isMobile = useIsMobile()
  if (isMobile) return <GalleryToolbarMobile providers={providers} />

  return (
    <div
      className={cn(
        'z-20 hidden h-16 items-center gap-3 md:flex',
        isScrolled && 'fixed top-0 md:right-12 xl:right-48',
      )}
    >
      <div className='flex items-center gap-5 rounded-full bg-gray-100/60 px-6 py-3 backdrop-blur-md transition-all duration-300 dark:bg-[rgba(36,36,36,0.6)]/60'>
        <ViewSwitch />
        <Link href='/explore'>
          <MapIcon
            absoluteStrokeWidth
            className='size-6 cursor-pointer transition-all duration-300 hover:scale-105'
            strokeWidth={2.25}
          />
        </Link>
        <a href={githubUrl} rel='noreferrer' target='_blank'>
          <GithubMark className='size-6 cursor-pointer transition-all duration-300 hover:scale-105' />
        </a>
        <GalleryLanguage className='size-6 transition-all duration-300 hover:scale-105' />
        <GalleryTheme className='size-6 transition-all duration-300 hover:scale-105' />
      </div>
      <GalleryAccountButton providers={providers} />
    </div>
  )
}

function GalleryToolbarMobile({
  providers,
}: {
  providers: SocialProviderName[]
}) {
  const lastScrollY = useRef(0)
  const [scrollPosition, setScrollPosition] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const diff = currentScrollY - lastScrollY.current
      setScrollPosition((prev) => Math.max(Math.min(prev + diff, 64), 0))
      lastScrollY.current = currentScrollY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div
      className='fixed left-1/2 z-49 h-16 -translate-x-1/2 transform transition-all duration-150 ease-out md:hidden'
      style={{
        bottom: `${-scrollPosition}px`,
        opacity: 1 - scrollPosition / 64,
      }}
    >
      <div className='flex items-center gap-3'>
        <div className='flex items-center gap-4 rounded-full bg-white/20 px-6 py-3 shadow-lg backdrop-blur-md transition-all duration-300 dark:bg-black/20'>
          <ViewSwitch />
          <Link href='/explore'>
            <MapIcon
              absoluteStrokeWidth
              className='size-6'
              strokeWidth={2.25}
            />
          </Link>
          <GalleryLanguage className='size-6' />
          <GalleryTheme className='size-6' />
        </div>
        <GalleryAccountButton providers={providers} />
      </div>
    </div>
  )
}

function ViewSwitch() {
  const layout = useGalleryLayout((state) => state.layout)
  const setLayout = useGalleryLayout((state) => state.setLayout)

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('layout')
    if (value === 'feed' || value === 'waterfall' || value === 'grid') {
      setLayout(value)
    }
  }, [setLayout])

  const change = (next: GalleryLayout) => {
    setLayout(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className='flex items-center gap-4'>
      <LayoutButton active={layout === 'feed'} onClick={() => change('feed')}>
        <GalleryThumbnails
          absoluteStrokeWidth
          className='size-6'
          strokeWidth={2.25}
        />
      </LayoutButton>
      <LayoutButton
        active={layout === 'waterfall'}
        onClick={() => change('waterfall')}
      >
        <LayoutPanelLeft
          absoluteStrokeWidth
          className='size-6'
          strokeWidth={2.25}
        />
      </LayoutButton>
      <LayoutButton active={layout === 'grid'} onClick={() => change('grid')}>
        <LayoutGrid absoluteStrokeWidth className='size-6' strokeWidth={2.25} />
      </LayoutButton>
    </div>
  )
}

function LayoutButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      className={cn(
        'cursor-pointer transition-all duration-300 hover:scale-105',
        !active &&
          'text-muted-foreground hover:text-black dark:hover:text-white',
      )}
      onClick={onClick}
      type='button'
    >
      {children}
    </button>
  )
}

function GalleryTabs() {
  const t = useTranslations('view')
  const pathname = usePathname()
  const router = useRouter()
  const locale = useLocale()
  const isScrolled = useScroll(132)

  return (
    <div
      className={cn(
        locale === 'zh' && 'font-tabs-zh text-lg md:text-[23px]',
        locale === 'en' && 'font-tabs-en text-base md:text-[23px]',
        isScrolled && [
          'sticky top-0 h-16 bg-white/80 shadow-lg backdrop-blur-xl',
          'transition-all duration-500 ease-in-out',
          'dark:bg-black/80 dark:shadow-[0_4px_6px_-1px_rgba(255,255,255,0.1)]',
        ],
        'z-10 my-5 flex h-16 w-full items-center justify-between px-6 md:justify-start md:gap-5 md:px-12 md:text-2xl xl:px-48',
      )}
    >
      {tabs.map((item) => (
        <button
          className={cn(
            pathname !== item.path && 'opacity-30 hover:opacity-80',
            'cursor-pointer text-gray-900 transition-all duration-300 hover:scale-105 dark:text-white',
          )}
          key={item.path}
          onClick={() => router.push(item.path)}
          type='button'
        >
          {t(item.label)}
        </button>
      ))}
    </div>
  )
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden='true'
      className={className}
      fill='none'
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      strokeWidth='2.25'
      viewBox='0 0 24 24'
    >
      <path d='M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4' />
      <path d='M9 18c-4.51 2-5-2-7-2' />
    </svg>
  )
}

function GalleryLanguage({ className }: { className?: string }) {
  const t = useTranslations('language')
  const { locale: currentLocale, onSelectChange } = useLanguageToggle()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger
        aria-label={t('language')}
        className='inline-flex cursor-pointer border-0 bg-transparent p-0 text-inherit'
      >
        <Globe
          absoluteStrokeWidth
          className={cn('size-6', !isOpen && className)}
          strokeWidth={2}
        />
      </PopoverTrigger>
      <PopoverContent
        align='end'
        className='w-36 border-none bg-white/80 p-1 shadow-lg backdrop-blur-md dark:bg-black/80'
        sideOffset={8}
      >
        <div className='space-y-1'>
          {routing.locales.map((locale) => (
            <Button
              className={cn(
                'w-full cursor-pointer justify-between text-sm font-normal focus-visible:border-none focus-visible:ring-0',
                locale === currentLocale && 'bg-accent dark:bg-accent/50',
              )}
              key={locale}
              onClick={() => onSelectChange(locale)}
              size='sm'
              variant='ghost'
            >
              {t(locale)}
              {locale === currentLocale ? <Check className='size-4' /> : null}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function GalleryTheme({ className }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme()

  const toggleTheme = () => {
    const next = resolvedTheme === 'light' ? 'dark' : 'light'
    if (!document.startViewTransition) {
      setTheme(next)
      return
    }
    document.startViewTransition(() => {
      flushSync(() => setTheme(next))
    })
  }

  return (
    <button
      aria-label='Toggle theme'
      className={cn('cursor-pointer', className)}
      onClick={toggleTheme}
      type='button'
    >
      <Sun
        absoluteStrokeWidth
        className={cn('size-6 dark:hidden', className)}
        strokeWidth={2}
      />
      <Moon
        absoluteStrokeWidth
        className={cn('hidden size-6 dark:block', className)}
        strokeWidth={2}
      />
    </button>
  )
}
