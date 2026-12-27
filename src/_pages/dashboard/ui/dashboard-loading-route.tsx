'use client'

import { usePathname } from 'next/navigation'
import {
  DashboardOverviewLoading,
  DashboardPhotosLoading,
  DashboardSettingsSkeleton,
  DashboardUsersSkeleton,
} from './dashboard-panel-loading'

export function DashboardLoadingRoute() {
  const pathname = usePathname()

  if (pathname.includes('/dashboard/library')) return <DashboardPhotosLoading />
  if (pathname.includes('/dashboard/users')) return <DashboardUsersSkeleton />
  if (pathname.includes('/dashboard/settings'))
    return <DashboardSettingsSkeleton />

  return <DashboardOverviewLoading />
}
