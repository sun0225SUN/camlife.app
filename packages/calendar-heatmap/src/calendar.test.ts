import { expect, it } from 'vitest'
import {
  activityLevel,
  buildCalendar,
  monthColumns,
  parseIsoDate,
} from './calendar'
import { themeScale } from './theme'

it('rejects dates that are not real calendar days', () => {
  expect(parseIsoDate('2024-02-31')).toBeUndefined()
  expect(parseIsoDate('2024-06-02')?.toISOString()).toBe(
    '2024-06-02T00:00:00.000Z',
  )
})

it('fills a year, starts the week on the chosen day, and derives levels', () => {
  const weeks = buildCalendar({
    data: [
      { date: '2024-01-01', count: 1 },
      { date: '2024-01-01', count: 1 },
      { date: '2024-06-02', count: 9 },
      { date: '2023-12-31', count: 4 },
    ],
    year: 2024,
    weekStart: 1,
    minLevel: 0,
    maxLevel: 4,
  })

  expect(weeks[0][0]).toMatchObject({
    date: '2024-01-01',
    count: 2,
    inRange: true,
  })
  expect(
    weeks.at(-1)?.find((cell) => cell.date === '2024-12-31'),
  ).toMatchObject({
    inRange: true,
  })
  expect(weeks.at(-1)?.[6].date).toBe('2025-01-05')
  const june = weeks.flat().find((cell) => cell.date === '2024-06-02')
  const january = weeks[0][0]
  expect(june?.level).toBe(4)
  expect(january?.level).toBeGreaterThan(0)
  expect(january?.level).toBeLessThan(june?.level ?? 0)
  expect(weeks.flat().some((cell) => cell.date === '2023-12-31')).toBe(false)
})

it('keeps an explicit level and leaves gaps at zero', () => {
  const weeks = buildCalendar({
    data: [
      { date: '2024-03-01', count: 8, level: 1 },
      { date: '2024-03-03', count: 2 },
    ],
    weekStart: 0,
    minLevel: 0,
    maxLevel: 4,
  })
  const cells = weeks.flat()
  expect(cells.find((cell) => cell.date === '2024-03-01')).toMatchObject({
    count: 8,
    level: 1,
  })
  expect(cells.find((cell) => cell.date === '2024-03-02')).toMatchObject({
    count: 0,
    level: 0,
    inRange: true,
  })
})

it('places month labels with enough room between them', () => {
  const weeks = buildCalendar({
    data: [],
    year: 2024,
    weekStart: 1,
    minLevel: 0,
    maxLevel: 4,
  })
  const columns = monthColumns(weeks)
  expect(columns[0]).toEqual({ month: 0, column: 0 })
  expect(columns).toHaveLength(12)
  expect(columns[1].column - columns[0].column).toBeGreaterThanOrEqual(3)
})

it('maps the busiest day to the top level', () => {
  expect(activityLevel(0, 10, 0, 4)).toBe(0)
  expect(activityLevel(10, 10, 0, 4)).toBe(4)
})

it('interpolates a two-color theme across the level count', () => {
  expect(themeScale(['#eee', '#111'], 0, 4)).toHaveLength(5)
  expect(themeScale(['#100', '#888', '#0a0'], -2, 2)).toHaveLength(5)
  expect(themeScale(['#111'], 0, 4)).toBeUndefined()
})
