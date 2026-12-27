'use client'

import { CalendarHeatmap } from '@camlife/calendar-heatmap'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { useSession } from '@/shared/auth'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { useAssetsStore } from '../model/assets-store'
import { getActivityYear, getPhotoContributions } from '../model/photo-activity'
import { useDatabasePhotos } from '../model/use-database-photos'

export function DashboardPage() {
  const t = useTranslations('dashboard')
  const locale = useLocale()
  const { data: session, isPending } = useSession()
  useDatabasePhotos()
  const assets = useAssetsStore((state) => state.assets)
  const year = useMemo(
    () => getActivityYear(assets, new Date().getFullYear()),
    [assets],
  )
  const contributions = useMemo(() => {
    return getPhotoContributions(assets, year)
  }, [assets, year])
  const total = contributions.reduce((sum, item) => sum + item.count, 0)
  const activeDays = contributions.length
  const name = session?.user.name.trim()

  return (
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
        <header className='flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2'>
          <h2 className='text-base font-medium'>{t('activity-title')}</h2>
          <p className='text-muted-foreground text-sm tabular-nums'>
            {t('activity-summary', { total, days: activeDays, year })}
          </p>
        </header>
        <div className='mt-6 overflow-x-auto pb-1'>
          <CalendarHeatmap
            contributions={contributions}
            label={t('activity-title')}
            locale={locale}
            year={year}
          />
        </div>
      </section>
    </main>
  )
}
