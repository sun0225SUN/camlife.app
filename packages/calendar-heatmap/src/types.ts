import type { CSSProperties, ReactElement } from 'react'

/** One day of activity. `date` is `yyyy-MM-dd`. `level` is optional and derived from `count` when omitted. */
export type Activity = {
  date: string
  count: number
  level?: number
}

export type CalendarContribution = Activity

/** 0 is Sunday. */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type DayName = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'

export type Labels = {
  months?: string[]
  weekdays?: string[]
  totalCount?: string
  legend?: {
    less?: string
    more?: string
  }
}

export type ThemeInput =
  { light: string[]; dark?: string[] } | { light?: string[]; dark: string[] }

export type ColorScheme = 'light' | 'dark'

export type CalendarView = 'flat' | '3d'

export type IsometricThemeName =
  | 'green'
  | 'season'
  | 'south-season'
  | 'night-view'
  | 'night-green'
  | 'rainbow'
  | 'halloween'
  | 'blocks'

export type CalendarBlockProps = {
  activity: Activity
  inRange: boolean
}

export type CalendarHeatmapProps = {
  /** Days to draw. Missing dates inside the range are treated as zero. */
  data?: readonly Activity[]
  /**
   * Calendar year to draw. When omitted, the range runs from the earliest
   * date in `data` to the latest. An empty calendar uses the current UTC year.
   */
  year?: number
  /** Square size in pixels. Omit it to let the calendar grow with its container. */
  blockSize?: number
  /** Gap between squares, in pixels. */
  blockMargin?: number
  /** Corner radius of each square, in pixels. */
  blockRadius?: number
  /** Label font size in pixels. */
  fontSize?: number
  /** First row of each week. Defaults to Sunday. */
  weekStart?: DayIndex
  /** Override month, weekday, legend, and total labels. */
  labels?: Labels
  /** Locale used for default labels and the default tooltip. */
  locale?: string
  /**
   * Colors for every level, or two colors to interpolate a scale.
   * Three colors interpolate a negative, zero, and positive scale when
   * `minLevel` is below zero.
   */
  theme?: ThemeInput
  /** Force a palette. Omit it to follow the page light and dark theme. */
  colorScheme?: ColorScheme
  /** Lowest level. Defaults to 0. */
  minLevel?: number
  /** Highest level. Defaults to 4. */
  maxLevel?: number
  /** Draw an empty pulsing calendar and ignore `data`. */
  loading?: boolean
  /** Weekday names to show, or `true` for Monday, Wednesday, and Friday. */
  showWeekdayLabels?: boolean | DayName[]
  showMonthLabels?: boolean
  showColorLegend?: boolean
  /**
   * Show `labels.totalCount` under the calendar.
   * `{{count}}` and `{{year}}` are replaced.
   */
  showTotalCount?: boolean
  /** `flat` draws the grid. `3d` draws isometric bars. */
  view?: CalendarView
  /** Palette used when `view` is `3d`. */
  isometricTheme?: IsometricThemeName
  /** Accessible name for the calendar. */
  label?: string
  className?: string
  style?: CSSProperties
  /** Replace the default date and count tooltip. */
  tooltips?: {
    activity?: (activity: Activity) => string
  }
  /** Wrap or replace a day square. The element is the default square. */
  renderBlock?: (
    block: ReactElement<Record<string, unknown>>,
    activity: Activity,
  ) => ReactElement
}
