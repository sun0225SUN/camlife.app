import type { CSSProperties } from 'react'
import type { ColorScheme, ThemeInput } from '../types'

function mix(from: string, to: string, steps: number) {
  if (steps <= 1) return [from]
  return Array.from({ length: steps }, (_, index) => {
    if (index === 0) return from
    if (index === steps - 1) return to
    const percent = Math.round((index / (steps - 1)) * 100)
    return `color-mix(in oklch, ${to} ${percent}%, ${from})`
  })
}

export function themeScale(
  colors: readonly string[],
  minLevel: number,
  maxLevel: number,
) {
  const count = maxLevel - minLevel + 1
  if (count <= 0) return undefined
  if (colors.length === count) return colors
  if (colors.length === 2) return mix(colors[0], colors[1], count)
  if (colors.length === 3 && minLevel < 0 && maxLevel > 0) {
    const zeroIndex = -minLevel
    const negative = mix(colors[0], colors[1], zeroIndex + 1)
    const positive = mix(colors[1], colors[2], count - zeroIndex)
    return [...negative.slice(0, -1), ...positive]
  }
  return undefined
}

export function themeStyle(
  theme: ThemeInput | undefined,
  colorScheme: ColorScheme | undefined,
  minLevel: number,
  maxLevel: number,
): CSSProperties {
  if (!theme) return {}
  const light =
    'light' in theme && theme.light
      ? themeScale(theme.light, minLevel, maxLevel)
      : undefined
  const dark =
    'dark' in theme && theme.dark
      ? themeScale(theme.dark, minLevel, maxLevel)
      : undefined
  const forced = colorScheme === 'dark' ? (dark ?? light) : light
  const variables: Record<string, string> = {}

  const write = (prefix: string, colors: readonly string[] | undefined) => {
    colors?.forEach((color, index) => {
      variables[`--calendar-${prefix}-${minLevel + index}`] = color
    })
  }

  if (colorScheme) {
    write('light', forced)
    write('dark', forced)
    return variables as CSSProperties
  }

  write('light', light ?? dark)
  write('dark', dark ?? light)
  return variables as CSSProperties
}
