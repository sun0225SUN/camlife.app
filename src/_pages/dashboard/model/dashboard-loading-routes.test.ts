import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const dashboard = 'app/[locale]/(protected)/dashboard'

it('shows each dashboard page its own loading skeleton', () => {
  expect(existsSync(`${dashboard}/loading.tsx`)).toBe(false)

  expect(readFileSync(`${dashboard}/(overview)/loading.tsx`, 'utf8')).toContain(
    'DashboardOverviewLoading',
  )
  expect(readFileSync(`${dashboard}/library/loading.tsx`, 'utf8')).toContain(
    'DashboardPhotosLoading',
  )
  expect(readFileSync(`${dashboard}/users/loading.tsx`, 'utf8')).toContain(
    'DashboardUsersLoading',
  )
  expect(readFileSync(`${dashboard}/settings/loading.tsx`, 'utf8')).toContain(
    'DashboardSettingsLoading',
  )
})
