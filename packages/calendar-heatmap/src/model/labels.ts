import type { CalendarHeatmapProps, DayName } from '../types'

export const DAY_NAMES = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
] as const satisfies readonly DayName[]

const DEFAULT_WEEKDAYS = new Set<DayName>(['mon', 'wed', 'fri'])

export function weekdayVisibility(
  show: CalendarHeatmapProps['showWeekdayLabels'],
) {
  if (show === false) return undefined
  if (Array.isArray(show)) return new Set(show)
  return DEFAULT_WEEKDAYS
}

export function legendText(locale: string) {
  if (locale.toLowerCase().startsWith('zh'))
    return { less: '较少', more: '较多' }
  return { less: 'Less', more: 'More' }
}

export function formatTotal(template: string, count: string, year: string) {
  return template.replaceAll('{{count}}', count).replaceAll('{{year}}', year)
}
