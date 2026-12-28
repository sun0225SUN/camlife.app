import type { IsometricThemeName } from '../types'
import { parseIsoDate } from './calendar'

const ANGLE = 30

/** Same panel size and step as github-profile-3d-contrib. */
export const PANEL = 18
export const STEP_X = 20
export const STEP_Y = STEP_X * Math.tan((ANGLE * Math.PI) / 180)
export const PANEL_Y = 10.39
export const FACE_SCALE_Y = 1.15
export const TOP_SKEW_X = 40.89

export type Point = {
  x: number
  y: number
}

export type Rgb = {
  r: number
  g: number
  b: number
}

type Palette = readonly [string, string, string, string, string]

type ThemeFrame = {
  background: string
  foreground: string
}

type NormalTheme = ThemeFrame & {
  type: 'normal'
  colors: Palette
}

type SeasonTheme = ThemeFrame & {
  type: 'season'
  palettes: readonly [Palette, Palette, Palette, Palette]
}

type RainbowTheme = ThemeFrame & {
  type: 'rainbow'
  saturation: string
  lightness: Palette
  duration: string
  hueRatio: number
}

type BitmapTheme = ThemeFrame & {
  type: 'bitmap'
}

export type IsometricTheme =
  NormalTheme | SeasonTheme | RainbowTheme | BitmapTheme

const green = ['#efefef', '#d8e887', '#8cc569', '#47a042', '#1d6a23'] as const

const halloween = [
  '#efefef',
  '#ffed4a',
  '#ffc402',
  '#fe9400',
  '#fa6100',
] as const

const nightView = [
  'rgb(25, 60, 130)',
  'rgb(25, 90, 210)',
  'rgb(25, 120, 220)',
  'rgb(25, 150, 230)',
  'rgb(25, 165, 240)',
] as const

const nightGreen = [
  '#444444',
  '#1B7D28',
  '#24A736',
  '#2DD143',
  '#57DA69',
] as const

const spring = ['#efefef', '#ffe7ff', '#edaeda', '#e492ca', '#ba7aad'] as const

const summer = green

const autumn = halloween

const winter = ['#efefef', '#999999', '#cccccc', '#dddddd', '#eeeeee'] as const

const day = { background: '#ffffff', foreground: '#00000f' }
const night = { background: '#00000f', foreground: '#eeeeff' }

export const isometricThemes = {
  green: { type: 'normal', ...day, colors: green },
  halloween: { type: 'normal', ...day, colors: halloween },
  'night-view': { type: 'normal', ...night, colors: nightView },
  'night-green': { type: 'normal', ...night, colors: nightGreen },
  season: {
    type: 'season',
    ...day,
    palettes: [spring, summer, autumn, winter],
  },
  'south-season': {
    type: 'season',
    ...day,
    palettes: [autumn, winter, spring, summer],
  },
  rainbow: {
    type: 'rainbow',
    ...night,
    saturation: '50%',
    lightness: ['20%', '30%', '35%', '40%', '50%'],
    duration: '10s',
    hueRatio: -7,
  },
  blocks: { type: 'bitmap', ...day },
} as const satisfies Record<IsometricThemeName, IsometricTheme>

/** Bar height from github-profile-3d-contrib: log10(count / 20 + 1) * 144 + 3. */
export function barHeight(count: number) {
  return Math.log10(Math.max(0, count) / 20 + 1) * 144 + 3
}

export const REST_BAR_HEIGHT = 3

export function sideLength(height: number, panelWidth = PANEL) {
  return height / (Math.hypot(PANEL, PANEL_Y) / panelWidth)
}

/** Grow a raised bar from the flat slab to its full height, over 3 seconds. */
export function barGrow(origin: Point, height: number, panelWidth = PANEL) {
  return {
    translate: `${origin.x} ${origin.y + height - REST_BAR_HEIGHT};${origin.x} ${origin.y}`,
    side: `${sideLength(REST_BAR_HEIGHT, panelWidth)};${sideLength(height, panelWidth)}`,
  }
}

export function parseColor(input: string): Rgb {
  const value = input.trim()
  if (value.startsWith('#')) {
    const raw = value.slice(1)
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((part) => `${part}${part}`)
            .join('')
        : raw
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
    }
  }
  const rgb = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) }
  }
  const hsl = value.match(/hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i)
  if (hsl) {
    return hslToRgb(Number(hsl[1]), Number(hsl[2]) / 100, Number(hsl[3]) / 100)
  }
  return { r: 0, g: 0, b: 0 }
}

export function formatRgb({ r, g, b }: Rgb) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
}

export function darker(color: string, amount: number) {
  const scale = 0.7 ** amount
  const { r, g, b } = parseColor(color)
  return formatRgb({
    r: Math.max(0, r * scale),
    g: Math.max(0, g * scale),
    b: Math.max(0, b * scale),
  })
}

export function mixColors(from: string, to: string, amount: number) {
  const start = parseColor(from)
  const end = parseColor(to)
  const mix = (left: number, right: number) => left + (right - left) * amount
  return formatRgb({
    r: mix(start.r, end.r),
    g: mix(start.g, end.g),
    b: mix(start.b, end.b),
  })
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const channel = (index: number) => {
    const value = (index + hue / 30) % 12
    const chroma = saturation * Math.min(lightness, 1 - lightness)
    return lightness - chroma * Math.max(-1, Math.min(value - 3, 9 - value, 1))
  }
  return { r: channel(0) * 255, g: channel(8) * 255, b: channel(4) * 255 }
}

export function seasonPattern(date: string) {
  const parsed = parseIsoDate(date)
  if (!parsed) return 0
  const sunday = new Date(parsed.getTime())
  sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay())
  const month = sunday.getUTCMonth() + 1
  const day = sunday.getUTCDate()
  const step = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : day <= 28 ? 3 : 4
  if (month === 9) return step
  if (month === 10 || month === 11) return 4
  if (month === 12) return 5 + step
  if (month === 1 || month === 2) return 9
  if (month === 3) return 10 + step
  if (month === 4 || month === 5) return 14
  if (month === 6) return 15 + step
  return 19
}

const seasonScales = new Map<IsometricThemeName, string[][]>()

function scalesFor(theme: SeasonTheme) {
  const [springPalette, summerPalette, autumnPalette, winterPalette] =
    theme.palettes
  const pairs = [
    [summerPalette, autumnPalette],
    [autumnPalette, winterPalette],
    [winterPalette, springPalette],
    [springPalette, summerPalette],
  ] as const
  return pairs.flatMap(([from, to]) =>
    [0.2, 0.4, 0.6, 0.8, 1].map((amount) =>
      from.map((color, index) => mixColors(color, to[index] ?? color, amount)),
    ),
  )
}

export function levelIndex(level: number, minLevel: number, maxLevel: number) {
  if (maxLevel <= minLevel) return 0
  const index = Math.round(((level - minLevel) / (maxLevel - minLevel)) * 4)
  return Math.min(4, Math.max(0, index))
}

export type FaceName = 'top' | 'left' | 'right'

const faceShade: Record<FaceName, number> = {
  top: 0,
  left: 0.5,
  right: 1,
}

export function faceColor(
  themeName: IsometricThemeName,
  level: number,
  face: FaceName,
  date: string,
  week: number,
) {
  const theme = isometricThemes[themeName]
  const shade = faceShade[face]
  if (theme.type === 'rainbow') {
    const hue = (((week * theme.hueRatio) % 360) + 360) % 360
    return darker(
      `hsl(${hue}, ${theme.saturation}, ${theme.lightness[level]})`,
      shade,
    )
  }
  if (theme.type === 'bitmap') return darker('#f8f8f8', shade)
  const colors =
    theme.type === 'normal'
      ? theme.colors
      : (seasonScales.get(themeName) ??
          seasonScales.set(themeName, scalesFor(theme)).get(themeName))?.[
          seasonPattern(date)
        ]
  return darker(colors?.[level] ?? '#efefef', shade)
}

export function rainbowDelay(week: number, hueRatio: number, duration: string) {
  const hue = (((week * hueRatio) % 360) + 360) % 360
  const seconds = Number.parseFloat(duration)
  return -((hue / 360) * seconds)
}

export function rainbowKeyframes() {
  const theme = isometricThemes.rainbow
  const hues = [0, 60, 120, 180, 240, 300, 360]
  const faces: FaceName[] = ['top', 'left', 'right']
  return theme.lightness
    .map((lightness, level) =>
      faces
        .map((face) => {
          const name = `calendar-iso-rainbow-l${level}-${face}`
          const stops = hues
            .map((hue, index) => {
              const at = ((index / (hues.length - 1)) * 100).toFixed(2)
              const fill = darker(
                `hsl(${hue}, ${theme.saturation}, ${lightness})`,
                faceShade[face],
              )
              return `${at}%{fill:${fill}}`
            })
            .join('')
          return `@keyframes ${name}{${stops}}`
        })
        .join(''),
    )
    .join('')
}

function scalePoint(point: Point, x: number, y: number): Point {
  return { x: point.x * x, y: point.y * y }
}

function skewY(point: Point, degrees: number): Point {
  return {
    x: point.x + point.y * Math.tan((degrees * Math.PI) / 180),
    y: point.y,
  }
}

function skewX(point: Point, degrees: number): Point {
  return {
    x: point.x,
    y: point.y + point.x * Math.tan((degrees * Math.PI) / 180),
  }
}

function shift(point: Point, x: number, y: number): Point {
  return { x: point.x + x, y: point.y + y }
}

function rect(width: number, height: number): Point[] {
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ]
}

export function barLocalPoints(height: number) {
  const side = sideLength(height)
  const scaled = (point: Point) => scalePoint(point, 1, FACE_SCALE_Y)
  const top = rect(PANEL, PANEL).map((point) =>
    skewY(skewX(scaled(point), TOP_SKEW_X), -ANGLE),
  )
  const left = rect(PANEL, side).map((point) => skewY(scaled(point), ANGLE))
  const right = rect(PANEL, side).map((point) =>
    shift(skewY(scaled(point), -ANGLE), PANEL, PANEL_Y),
  )
  return { top, left, right }
}

export function barOrigin(column: number, row: number, height: number) {
  return {
    x: (column - row) * STEP_X,
    y: (column + row) * STEP_Y - height,
  }
}

export function boundsOf(points: readonly Point[]) {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return {
    x: minX,
    y: minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  }
}
