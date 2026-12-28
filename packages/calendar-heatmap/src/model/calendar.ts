import type { Activity, DayIndex } from '../types'

const DAY_MS = 24 * 60 * 60 * 1000

export type CalendarCell = {
  date: string
  count: number
  level: number
  inRange: boolean
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseIsoDate(value: string) {
  const match = ISO_DATE.exec(value)
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined
  }
  return date
}

export function formatIsoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS)
}

function startOfWeek(date: Date, weekStart: DayIndex) {
  const delta = (date.getUTCDay() - weekStart + 7) % 7
  return addDays(date, -delta)
}

export function activityLevel(
  count: number,
  maxCount: number,
  minLevel: number,
  maxLevel: number,
) {
  if (count <= 0 || maxCount <= 0 || maxLevel <= minLevel) return minLevel
  const steps = maxLevel - minLevel
  return Math.min(
    maxLevel,
    minLevel + Math.ceil(Math.sqrt(count / maxCount) * steps),
  )
}

function clampLevel(level: number, minLevel: number, maxLevel: number) {
  return Math.min(maxLevel, Math.max(minLevel, level))
}

export function calendarRange(
  data: readonly Activity[],
  year: number | undefined,
) {
  if (year !== undefined) {
    return {
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year, 11, 31)),
    }
  }

  const dates = data.flatMap((item) => {
    const date = parseIsoDate(item.date)
    return date ? [date] : []
  })
  if (dates.length === 0) {
    const current = new Date().getUTCFullYear()
    return {
      start: new Date(Date.UTC(current, 0, 1)),
      end: new Date(Date.UTC(current, 11, 31)),
    }
  }

  const times = dates.map((date) => date.getTime())
  return {
    start: new Date(Math.min(...times)),
    end: new Date(Math.max(...times)),
  }
}

export function buildCalendar({
  data,
  year,
  weekStart,
  minLevel,
  maxLevel,
}: {
  data: readonly Activity[]
  year?: number
  weekStart: DayIndex
  minLevel: number
  maxLevel: number
}) {
  const counts = new Map<string, { count: number; level?: number }>()
  for (const item of data) {
    const date = parseIsoDate(item.date)
    if (!date || (year !== undefined && date.getUTCFullYear() !== year))
      continue
    if (!Number.isFinite(item.count)) continue
    const key = formatIsoDate(date)
    const current = counts.get(key)
    counts.set(key, {
      count: (current?.count ?? 0) + item.count,
      level: Number.isFinite(item.level) ? item.level : current?.level,
    })
  }

  const maxCount = Math.max(
    0,
    ...[...counts.values()].map((item) => Math.max(0, item.count)),
  )
  const { start, end } = calendarRange(data, year)
  const first = startOfWeek(start, weekStart)
  const lastWeekday = (weekStart + 6) % 7
  const endDelta = (lastWeekday - end.getUTCDay() + 7) % 7
  const last = addDays(end, endDelta)
  const weeks: CalendarCell[][] = []

  for (
    let cursor = first;
    cursor.getTime() <= last.getTime();
    cursor = addDays(cursor, 7)
  ) {
    weeks.push(
      Array.from({ length: 7 }, (_, offset) => {
        const date = addDays(cursor, offset)
        const key = formatIsoDate(date)
        const stored = counts.get(key)
        const count = stored?.count ?? 0
        const inRange =
          date.getTime() >= start.getTime() && date.getTime() <= end.getTime()
        const level =
          stored?.level !== undefined
            ? clampLevel(stored.level, minLevel, maxLevel)
            : activityLevel(count, maxCount, minLevel, maxLevel)
        return { date: key, count, level, inRange }
      }),
    )
  }

  return weeks
}

export function monthColumns(weeks: readonly CalendarCell[][]) {
  const columns: { month: number; column: number }[] = []
  let previousColumn = Number.NEGATIVE_INFINITY
  weeks.forEach((week, column) => {
    const firstOfMonth = week.find((cell) => {
      if (!cell.inRange) return false
      return cell.date.endsWith('-01')
    })
    if (!firstOfMonth || column - previousColumn < 3) return
    columns.push({
      month: Number(firstOfMonth.date.slice(5, 7)) - 1,
      column,
    })
    previousColumn = column
  })
  return columns
}
