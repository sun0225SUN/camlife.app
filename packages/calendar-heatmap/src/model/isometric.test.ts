import { expect, it } from 'vitest'
import {
  barGrow,
  barHeight,
  barOrigin,
  darker,
  faceColor,
  levelIndex,
  seasonPattern,
  sideLength,
} from './isometric'

it('uses the reference bar height', () => {
  expect(barHeight(0)).toBe(3)
  expect(barHeight(20)).toBeCloseTo(46.35, 1)
  expect(sideLength(3)).toBeCloseTo(2.6, 1)
  expect(barHeight(1)).toBeGreaterThan(barHeight(0))
  expect(barHeight(1)).toBeLessThan(barHeight(20))
})

it('grows a raised bar up from the flat slab', () => {
  const origin = barOrigin(2, 1, 46)
  const motion = barGrow(origin, 46)
  expect(motion.translate.startsWith(`${origin.x} `)).toBe(true)
  expect(motion.translate.endsWith(`${origin.x} ${origin.y}`)).toBe(true)
  expect(motion.side.startsWith(`${sideLength(3)}`)).toBe(true)
})

it('maps a level onto the five theme steps', () => {
  expect(levelIndex(0, 0, 4)).toBe(0)
  expect(levelIndex(4, 0, 4)).toBe(4)
  expect(levelIndex(2, 0, 4)).toBe(2)
})

it('darkens a face by the same ratio as the reference chart', () => {
  expect(darker('#ffffff', 0)).toBe('rgb(255, 255, 255)')
  expect(darker('#ffffff', 1)).toBe('rgb(179, 179, 179)')
})

it('picks the season band from the week that contains the day', () => {
  expect(seasonPattern('2024-09-01')).toBe(0)
  expect(seasonPattern('2024-10-15')).toBe(4)
  expect(seasonPattern('2024-12-01')).toBe(5)
  expect(seasonPattern('2024-07-15')).toBe(19)
})

it('uses a darker right face than the top for a solid theme', () => {
  const top = faceColor('green', 4, 'top', '2024-06-02', 0)
  const right = faceColor('green', 4, 'right', '2024-06-02', 0)
  expect(top).not.toBe(right)
})
