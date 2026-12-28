'use client'

import {
  type CSSProperties,
  isValidElement,
  type ReactElement,
  useMemo,
} from 'react'
import { buildCalendar, monthColumns } from '../model/calendar'
import {
  DAY_NAMES,
  formatTotal,
  legendText,
  weekdayVisibility,
} from '../model/labels'
import { themeStyle } from '../model/theme'
import type {
  Activity,
  CalendarHeatmapProps,
  DayIndex,
  IsometricThemeName,
} from '../types'
import { IsometricCalendar } from './isometric-calendar'
import './calendar-heatmap.css'

const EMPTY_DATA: Activity[] = []

export function CalendarHeatmap({
  data = [],
  year,
  blockSize,
  blockMargin,
  blockRadius,
  fontSize,
  weekStart = 0,
  labels,
  locale = 'en',
  theme,
  colorScheme,
  minLevel = 0,
  maxLevel = 4,
  loading = false,
  showWeekdayLabels,
  showMonthLabels = true,
  showColorLegend = true,
  showTotalCount = false,
  label,
  view = 'flat',
  isometricTheme = 'green',
  className,
  style,
  tooltips,
  renderBlock,
}: CalendarHeatmapProps) {
  const source = loading ? EMPTY_DATA : data
  const weeks = useMemo(
    () =>
      buildCalendar({
        data: source,
        year,
        weekStart,
        minLevel,
        maxLevel,
      }),
    [source, year, weekStart, minLevel, maxLevel],
  )
  const months = useMemo(() => monthColumns(weeks), [weeks])
  const monthLabels = useMemo(() => {
    if (labels?.months && labels.months.length >= 12) return labels.months
    const formatter = new Intl.DateTimeFormat(locale, {
      month: 'short',
      timeZone: 'UTC',
    })
    return Array.from({ length: 12 }, (_, month) =>
      formatter.format(new Date(Date.UTC(2024, month, 1))),
    )
  }, [labels?.months, locale])
  const weekdayLabels = useMemo(() => {
    if (labels?.weekdays && labels.weekdays.length >= 7) return labels.weekdays
    const formatter = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      weekday: 'narrow',
    })
    return Array.from({ length: 7 }, (_, day) =>
      formatter.format(new Date(Date.UTC(2023, 0, 1 + day))),
    )
  }, [labels?.weekdays, locale])
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }),
    [locale],
  )
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const visibleWeekdays = weekdayVisibility(showWeekdayLabels)
  const orderedDays = Array.from(
    { length: 7 },
    (_, index) => ((weekStart + index) % 7) as DayIndex,
  )
  const legend = { ...legendText(locale), ...labels?.legend }
  const levels = Array.from(
    { length: Math.max(0, maxLevel - minLevel + 1) },
    (_, index) => minLevel + index,
  )
  const total = weeks
    .flat()
    .reduce(
      (sum, cell) => sum + (cell.inRange ? Math.max(0, cell.count) : 0),
      0,
    )
  const totalYear =
    year ?? Number(weeks[0]?.find((cell) => cell.inRange)?.date.slice(0, 4))
  const variables = {
    ...themeStyle(theme, colorScheme, minLevel, maxLevel),
    ...(blockSize !== undefined
      ? { '--calendar-cell-size': `${blockSize}px` }
      : {}),
    ...(blockMargin !== undefined
      ? { '--calendar-block-margin': `${blockMargin}px` }
      : {}),
    ...(blockRadius !== undefined
      ? { '--calendar-block-radius': `${blockRadius}px` }
      : {}),
    ...(fontSize !== undefined
      ? { '--calendar-font-size': `${fontSize}px` }
      : {}),
    ...style,
  } as CSSProperties

  return (
    <section
      aria-busy={loading || undefined}
      aria-label={label}
      className={['calendar-heatmap', className].filter(Boolean).join(' ')}
      data-color-scheme={colorScheme}
      data-loading={loading || undefined}
      data-theme={theme ? '' : undefined}
      data-view={view}
    >
      {view === '3d' ? (
        <IsometricCalendar
          countLabel={(count) => numberFormatter.format(count)}
          dateLabel={(date) =>
            dateFormatter.format(new Date(`${date}T00:00:00.000Z`))
          }
          loading={loading}
          maxLevel={maxLevel}
          minLevel={minLevel}
          monthLabels={monthLabels}
          renderBlock={renderBlock}
          showMonthLabels={showMonthLabels}
          themeName={isometricTheme as IsometricThemeName}
          tooltip={tooltips?.activity}
          weeks={weeks}
        />
      ) : (
        <div className='calendar-heatmap__layout' style={variables}>
          {showMonthLabels ? (
            <div
              aria-hidden='true'
              className='calendar-heatmap__months'
              data-with-weekdays={visibleWeekdays ? '' : undefined}
              style={{
                gridTemplateColumns: `repeat(${weeks.length}, var(--calendar-cell-size))`,
              }}
            >
              {months.map((month) => (
                <span
                  className='calendar-heatmap__month'
                  key={`${month.column}-${month.month}`}
                  style={{ gridColumnStart: month.column + 1 }}
                >
                  {monthLabels[month.month]}
                </span>
              ))}
            </div>
          ) : null}

          <div
            className='calendar-heatmap__body'
            data-with-weekdays={visibleWeekdays ? '' : undefined}
          >
            {visibleWeekdays ? (
              <div aria-hidden='true' className='calendar-heatmap__weekdays'>
                {orderedDays.map((day) => (
                  <span key={DAY_NAMES[day]}>
                    {visibleWeekdays.has(DAY_NAMES[day])
                      ? weekdayLabels[day]
                      : ''}
                  </span>
                ))}
              </div>
            ) : null}
            <div
              className='calendar-heatmap__weeks'
              style={{
                gridTemplateColumns: `repeat(${weeks.length}, var(--calendar-cell-size))`,
              }}
            >
              {weeks.map((week) => (
                <div className='calendar-heatmap__week' key={week[0].date}>
                  {week.map((cell) => (
                    <DaySquare
                      activity={{
                        date: cell.date,
                        count: cell.count,
                        level: cell.level,
                      }}
                      inRange={cell.inRange}
                      key={cell.date}
                      loading={loading}
                      renderBlock={renderBlock}
                      dateLabel={dateFormatter.format(
                        new Date(`${cell.date}T00:00:00.000Z`),
                      )}
                      countLabel={numberFormatter.format(cell.count)}
                      tooltip={tooltips?.activity}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {showColorLegend || showTotalCount ? (
            <div className='calendar-heatmap__footer'>
              {showTotalCount ? (
                <p className='calendar-heatmap__total'>
                  {formatTotal(
                    labels?.totalCount ?? '{{count}}',
                    numberFormatter.format(total),
                    Number.isFinite(totalYear) ? String(totalYear) : '',
                  )}
                </p>
              ) : (
                <span />
              )}
              {showColorLegend ? (
                <div aria-hidden='true' className='calendar-heatmap__legend'>
                  <span>{legend.less}</span>
                  <span className='calendar-heatmap__legend-scale'>
                    {levels.map((level) => (
                      <i
                        data-level={level}
                        key={level}
                        style={dayColor(level)}
                      />
                    ))}
                  </span>
                  <span>{legend.more}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}

function dayColor(level: number): CSSProperties | undefined {
  return {
    '--day-color': `var(--calendar-light-${level}, var(--calendar-level-${level}))`,
    '--day-color-dark': `var(--calendar-dark-${level}, var(--calendar-light-${level}, var(--calendar-level-${level})))`,
  } as CSSProperties
}

function DaySquare({
  activity,
  inRange,
  loading,
  dateLabel,
  countLabel,
  tooltip,
  renderBlock,
}: {
  activity: Activity
  inRange: boolean
  loading: boolean
  dateLabel: string
  countLabel: string
  tooltip?: (activity: Activity) => string
  renderBlock?: CalendarHeatmapProps['renderBlock']
}) {
  if (!inRange) {
    return (
      <span
        aria-hidden='true'
        className='calendar-heatmap__day'
        data-outside='true'
      />
    )
  }

  const text = loading
    ? undefined
    : (tooltip?.(activity) ?? `${dateLabel} · ${countLabel}`)
  const square = (
    <button
      aria-label={text}
      className='calendar-heatmap__day'
      data-level={activity.level}
      disabled={loading || undefined}
      style={dayColor(activity.level ?? 0)}
      title={text}
      type='button'
    />
  )
  if (!renderBlock || !isValidElement(square)) return square
  return renderBlock(square as ReactElement<Record<string, unknown>>, activity)
}
