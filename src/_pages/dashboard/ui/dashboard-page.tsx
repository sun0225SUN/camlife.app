'use client'

import {
  CalendarHeatmap,
  type IsometricThemeName,
} from '@camlife/calendar-heatmap'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import { useSession } from '@/shared/auth'
import { cn } from '@/shared/lib/cn'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { useAssetsStore } from '../model/assets-store'
import {
  getActivityYears,
  getPhotoContributions,
  groupPhotosByActivityDate,
} from '../model/photo-activity'
import { useDatabasePhotos } from '../model/use-database-photos'
import { ActivityDayPopover } from './activity-day-popover'

export function DashboardPage() {
  const t = useTranslations('dashboard')
  const locale = useLocale()
  const { data: session, isPending } = useSession()
  useDatabasePhotos()
  const assets = useAssetsStore((state) => state.assets)
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState<number | 'all'>(currentYear)
  const [view, setView] = useState<'flat' | '3d'>('flat')
  const [isometricTheme, setIsometricTheme] =
    useState<IsometricThemeName>('green')
  const years = useMemo(
    () => getActivityYears(assets, currentYear),
    [assets, currentYear],
  )
  const contributionsByYear = useMemo(
    () =>
      new Map(
        years.map(
          (item) => [item, getPhotoContributions(assets, item)] as const,
        ),
      ),
    [assets, years],
  )
  const photosByDate = useMemo(
    () => groupPhotosByActivityDate(assets),
    [assets],
  )
  const visibleYears = year === 'all' ? years : [year]
  const contributions = visibleYears.flatMap(
    (item) => contributionsByYear.get(item) ?? [],
  )
  const total = contributions.reduce((sum, item) => sum + item.count, 0)
  const activeDays = contributions.filter((item) => item.count > 0).length
  const summary =
    year === 'all'
      ? t('activity-summary-all', { total, days: activeDays })
      : t('activity-summary', { total, days: activeDays, year })
  const name = session?.user.name.trim()

  return (
    <div className='h-full min-h-0 min-w-0 flex-1 overflow-y-auto'>
      <main className='mx-auto flex w-full max-w-6xl flex-col px-6 py-8 md:px-10 md:py-10'>
        <header className='flex items-center gap-2'>
          <SidebarTrigger className='md:hidden' />
          <h1 className='text-3xl font-semibold tracking-tight'>
            {isPending || !name
              ? t('welcome-generic')
              : t('welcome-name', { name })}
          </h1>
        </header>
        <p className='text-muted-foreground mt-2 text-sm'>
          {t('overview-description')}
        </p>

        <section className='border-border mt-10 rounded-xl border px-5 py-5 md:px-6 md:py-6'>
          <header className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
            <h2 className='text-base font-medium'>{t('activity-title')}</h2>
            <div
              aria-label={t('activity-years')}
              className='flex flex-wrap justify-end gap-1.5'
              role='tablist'
            >
              <YearTab
                label={t('activity-all')}
                onSelect={() => setYear('all')}
                selected={year === 'all'}
              />
              {years.map((item) => (
                <YearTab
                  key={item}
                  label={String(item)}
                  onSelect={() => setYear(item)}
                  selected={item === year}
                />
              ))}
            </div>
          </header>
          <div className='mt-6 flex flex-col gap-12 overflow-x-auto pb-1'>
            {visibleYears.map((item, index) => (
              <div key={item}>
                {year === 'all' ? (
                  <p className='mb-4 text-base font-medium tabular-nums'>
                    {item}
                  </p>
                ) : null}
                <CalendarHeatmap
                  data={contributionsByYear.get(item) ?? []}
                  isometricTheme={isometricTheme}
                  label={`${t('activity-title')} ${item}`}
                  locale={locale}
                  renderBlock={(block, activity) => {
                    const photos = photosByDate.get(activity.date)
                    if (!photos?.length) return block
                    return (
                      <ActivityDayPopover
                        label={t('activity-day-photos', {
                          date: activityDateLabel(activity.date, locale),
                          count: photos.length,
                        })}
                        photos={photos.map((photo) => ({
                          id: photo.id,
                          src: photo.thumbUrl,
                          fullSrc: photo.url,
                          title: photo.title || photo.name,
                        }))}
                      >
                        {block}
                      </ActivityDayPopover>
                    )
                  }}
                  showColorLegend={
                    view === 'flat' && index === visibleYears.length - 1
                  }
                  view={view}
                  year={item}
                />
              </div>
            ))}
          </div>
          <div className='mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2'>
            <p className='text-muted-foreground text-sm tabular-nums'>
              {summary}
            </p>
            <div className='ml-auto flex flex-col items-end gap-2'>
              {view === '3d' ? (
                <div
                  aria-label={t('activity-themes')}
                  className='flex max-w-xl flex-wrap justify-end gap-1.5'
                  role='tablist'
                >
                  {isometricThemeNames.map((name) => (
                    <YearTab
                      key={name}
                      label={t(`activity-theme-${name}`)}
                      onSelect={() => setIsometricTheme(name)}
                      selected={isometricTheme === name}
                    />
                  ))}
                </div>
              ) : null}
              <div
                aria-label={t('activity-view')}
                className='flex gap-1.5'
                role='tablist'
              >
                <YearTab
                  label={t('activity-flat')}
                  onSelect={() => setView('flat')}
                  selected={view === 'flat'}
                />
                <YearTab
                  label={t('activity-3d')}
                  onSelect={() => setView('3d')}
                  selected={view === '3d'}
                />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function activityDateLabel(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`))
}

const isometricThemeNames = [
  'green',
  'season',
  'south-season',
  'night-view',
  'night-green',
  'rainbow',
  'halloween',
  'blocks',
] as const satisfies readonly IsometricThemeName[]

function YearTab({
  label,
  selected,
  onSelect,
}: {
  label: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      aria-selected={selected}
      className={cn(
        'h-7 cursor-pointer rounded-full px-2.5 text-xs tabular-nums',
        selected
          ? 'bg-foreground text-background'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
      onClick={onSelect}
      role='tab'
      type='button'
    >
      {label}
    </button>
  )
}
