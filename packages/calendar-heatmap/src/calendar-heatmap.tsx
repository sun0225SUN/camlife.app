import { useMemo } from 'react'
import './calendar-heatmap.css'

export type CalendarContribution = {
  date: string
  count: number
}

export type CalendarHeatmapProps = {
  contributions: readonly CalendarContribution[]
  year: number
  label: string
  locale?: string
}

type CalendarDay = {
  date: Date
  count: number
  inYear: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

function buildCalendar(
  contributions: readonly CalendarContribution[],
  year: number,
) {
  const counts = new Map<string, number>()
  for (const contribution of contributions) {
    if (!Number.isFinite(contribution.count) || contribution.count <= 0)
      continue
    const date = new Date(`${contribution.date}T00:00:00.000Z`)
    if (!Number.isNaN(date.getTime()) && date.getUTCFullYear() === year) {
      const key = dateKey(date)
      counts.set(key, (counts.get(key) ?? 0) + contribution.count)
    }
  }

  const first = new Date(Date.UTC(year, 0, 1))
  const start = new Date(Date.UTC(year, 0, 1 - first.getUTCDay()))
  const last = new Date(Date.UTC(year, 11, 31))
  const end = new Date(Date.UTC(year, 11, 31 + (6 - last.getUTCDay())))
  const weeks: CalendarDay[][] = []

  for (
    let cursor = start;
    cursor <= end;
    cursor = new Date(cursor.getTime() + 7 * DAY_MS)
  ) {
    weeks.push(
      Array.from({ length: 7 }, (_, weekday) => {
        const date = new Date(cursor.getTime() + weekday * DAY_MS)
        return {
          date,
          count: counts.get(dateKey(date)) ?? 0,
          inYear: date.getUTCFullYear() === year,
        }
      }),
    )
  }

  return weeks
}

export function CalendarHeatmap({
  contributions,
  year,
  label,
  locale = 'en',
}: CalendarHeatmapProps) {
  const weeks = useMemo(
    () => buildCalendar(contributions, year),
    [contributions, year],
  )
  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }),
    [locale],
  )
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }),
    [locale],
  )
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const weekdayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'narrow' }),
    [locale],
  )
  const maxCount = Math.max(0, ...weeks.flat().map((day) => day.count))
  const months = weeks.flatMap((week, index) => {
    const firstOfMonth = week.find(
      ({ date }) => date.getUTCDate() === 1 && date.getUTCFullYear() === year,
    )
    return firstOfMonth
      ? [{ label: monthFormatter.format(firstOfMonth.date), column: index + 2 }]
      : []
  })
  const weekdays = [1, 3, 5].map((day) =>
    weekdayFormatter.format(new Date(Date.UTC(2023, 0, day + 1))),
  )
  const weekdayLabels = new Map([
    [1, weekdays[0]],
    [3, weekdays[1]],
    [5, weekdays[2]],
  ])

  return (
    <div aria-label={label} className='calendar-heatmap' role='img'>
      <div
        aria-hidden='true'
        className='calendar-heatmap__months'
        style={{
          gridTemplateColumns: `repeat(${weeks.length}, var(--calendar-cell-size))`,
        }}
      >
        {months.map((month) => (
          <span
            className='calendar-heatmap__month'
            key={`${month.column}-${month.label}`}
            style={{ gridColumnStart: month.column - 1 }}
          >
            {month.label}
          </span>
        ))}
      </div>

      <div className='calendar-heatmap__body'>
        <div aria-hidden='true' className='calendar-heatmap__weekdays'>
          {['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map(
            (weekday, index) => (
              <span key={weekday}>{weekdayLabels.get(index) ?? ''}</span>
            ),
          )}
        </div>
        <div
          className='calendar-heatmap__weeks'
          style={{
            gridTemplateColumns: `repeat(${weeks.length}, var(--calendar-cell-size))`,
          }}
        >
          {weeks.map((week) => (
            <div className='calendar-heatmap__week' key={dateKey(week[0].date)}>
              {week.map(({ date, count, inYear }) => {
                const relative = maxCount > 0 ? count / maxCount : 0
                const level =
                  count === 0
                    ? 0
                    : Math.min(5, Math.ceil(Math.sqrt(relative) * 5))
                const activity = `${dateFormatter.format(date)} · ${numberFormatter.format(count)}`
                return (
                  <span
                    aria-hidden='true'
                    className='calendar-heatmap__day'
                    data-level={level}
                    data-outside-year={!inYear || undefined}
                    key={dateKey(date)}
                    title={activity}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden='true' className='calendar-heatmap__legend'>
        <span>{locale.startsWith('zh') ? '较少' : 'Less'}</span>
        <span className='calendar-heatmap__legend-scale'>
          {[0, 1, 2, 3, 4, 5].map((level) => (
            <i data-level={level} key={level} />
          ))}
        </span>
        <span>{locale.startsWith('zh') ? '较多' : 'More'}</span>
      </div>
    </div>
  )
}
