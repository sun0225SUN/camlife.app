import { Suspense } from 'react'
import {
  DashboardSettingsLoading,
  DashboardSettingsPage,
} from '@/_pages/dashboard'

export default function Page() {
  return (
    <Suspense fallback={<DashboardSettingsLoading />}>
      <DashboardSettingsPage />
    </Suspense>
  )
}
