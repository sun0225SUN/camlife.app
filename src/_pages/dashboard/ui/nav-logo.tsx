'use client'

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { CamlifeLogoIcon } from '@/shared/ui/brand-logo'
import { useSidebar } from '@/shared/ui/sidebar'
import { NavLabel } from './nav-label'

export function NavLogo() {
  const t = useTranslations('dashboard')
  const { open, isMobile, toggleSidebar } = useSidebar()
  const expanded = open || isMobile
  const label = expanded ? t('collapse-sidebar') : t('expand-sidebar')

  return (
    <div className='group/brand relative flex h-10 items-center'>
      <Link
        aria-label='CamLife'
        inert={!expanded}
        className='font-logo flex h-full max-w-full items-center overflow-hidden rounded-lg text-3xl leading-none select-none'
        href='/'
      >
        <span className='grid size-8 shrink-0 place-items-center'>
          {/* Abril Fatface’s CamLife wordmark spans 0.783em including overshoot. */}
          <CamlifeLogoIcon
            viewBox='137 137 750 750'
            className={cn(
              'size-[0.783em] motion-safe:transition-[opacity,scale] motion-safe:duration-200 motion-safe:ease-out',
              !expanded &&
                'group-has-[:is(button:hover,button:focus-visible)]/brand:opacity-0 motion-safe:group-has-[:is(button:hover,button:focus-visible)]/brand:scale-85',
            )}
          />
        </span>
        <NavLabel className='ml-1.5 tracking-wider'>CamLife</NavLabel>
      </Link>
      <button
        type='button'
        aria-label={label}
        aria-expanded={expanded}
        title={label}
        className={cn(
          'group/toggle hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring absolute right-0 grid size-8 cursor-pointer place-items-center rounded-lg outline-none focus-visible:ring-2 motion-safe:transition-[opacity,color,background-color] motion-safe:duration-200 motion-safe:ease-out',
          expanded
            ? 'text-muted-foreground'
            : 'opacity-0 hover:opacity-100 focus-visible:opacity-100',
        )}
        onClick={toggleSidebar}
      >
        {expanded ? (
          <PanelLeftClose aria-hidden='true' className='size-4.5' />
        ) : (
          <PanelLeftOpen
            aria-hidden='true'
            className='size-4.5 motion-safe:scale-85 motion-safe:transition-[scale] motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover/toggle:scale-100 motion-safe:group-focus-visible/toggle:scale-100'
          />
        )}
      </button>
    </div>
  )
}
