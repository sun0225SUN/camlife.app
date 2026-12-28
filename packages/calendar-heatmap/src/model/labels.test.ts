import { expect, it } from 'vitest'
import { formatTotal, legendText, weekdayVisibility } from './labels'

it('uses the Chinese legend for a zh locale', () => {
  expect(legendText('zh-CN')).toEqual({ less: '较少', more: '较多' })
  expect(legendText('en')).toEqual({ less: 'Less', more: 'More' })
})

it('replaces the count and year tokens', () => {
  expect(formatTotal('{{count}} in {{year}}', '12', '2024')).toBe('12 in 2024')
})

it('shows Monday, Wednesday, and Friday unless the caller chooses', () => {
  expect(weekdayVisibility(undefined)?.has('mon')).toBe(true)
  expect(weekdayVisibility(undefined)?.has('sun')).toBe(false)
  expect(weekdayVisibility(false)).toBeUndefined()
  expect([...(weekdayVisibility(['sun']) ?? [])]).toEqual(['sun'])
})
