# Calendar heatmap API

Import the component and its types from `@camlife/calendar-heatmap`.

```tsx
import {
  CalendarHeatmap,
  type Activity,
  type CalendarHeatmapProps,
} from '@camlife/calendar-heatmap'
```

`CalendarContribution` is another name for `Activity`.

## Activity

| Field   | Type     | Required | Meaning                                                       |
| ------- | -------- | -------- | ------------------------------------------------------------- |
| `date`  | `string` | yes      | Calendar day, `yyyy-MM-dd`. Invalid dates are ignored.        |
| `count` | `number` | yes      | Amount recorded that day. Duplicate dates are added together. |
| `level` | `number` | no       | Intensity. When omitted, the package derives it from `count`. |

A derived level uses the largest count in the visible range. Zero stays at `minLevel`. The busiest day is `maxLevel`. Values in between use the square root of `count / maxCount`, so a few busy days do not flatten the rest of the year.

An explicit `level` is clamped to `[minLevel, maxLevel]`.

## CalendarHeatmap

```tsx
;<CalendarHeatmap data={data} year={2024} locale='zh' label='Photo activity' />
```

| Prop                | Type                             | Default                   | Meaning                                                                                                           |
| ------------------- | -------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `data`              | `readonly Activity[]`            | `[]`                      | Days to draw. Dates inside the range that are missing are zero.                                                   |
| `year`              | `number`                         | the data range            | Draw 1 January through 31 December of this year. Data outside the year is ignored.                                |
| `weekStart`         | `0`–`6`                          | `0`                       | First row. `0` is Sunday.                                                                                         |
| `minLevel`          | `number`                         | `0`                       | Lowest intensity.                                                                                                 |
| `maxLevel`          | `number`                         | `4`                       | Highest intensity.                                                                                                |
| `locale`            | `string`                         | `"en"`                    | Locale for default month names, weekday names, dates, and numbers.                                                |
| `labels`            | `Labels`                         | locale defaults           | Replaces month names, weekday names, legend text, or the total line.                                              |
| `label`             | `string`                         | none                      | Accessible name for the calendar.                                                                                 |
| `blockSize`         | `number`                         | fluid                     | Square size in pixels. Omit it and the square grows with the container, from 10px to 24px.                        |
| `blockMargin`       | `number`                         | `3`                       | Gap between squares, in pixels.                                                                                   |
| `blockRadius`       | `number`                         | `3.2`                     | Corner radius in pixels.                                                                                          |
| `fontSize`          | `number`                         | `11`                      | Label size in pixels.                                                                                             |
| `showMonthLabels`   | `boolean`                        | `true`                    | Month names above the grid. A month is skipped when it would sit on top of the previous label.                    |
| `showWeekdayLabels` | `boolean` or day names           | Monday, Wednesday, Friday | `false` hides them. `true` shows those three days. An array such as `['mon', 'fri']` chooses the rows.            |
| `showColorLegend`   | `boolean`                        | `true`                    | Less-to-more scale under the grid.                                                                                |
| `showTotalCount`    | `boolean`                        | `false`                   | Total under the grid.                                                                                             |
| `loading`           | `boolean`                        | `false`                   | Empty pulsing grid. `data` is ignored.                                                                            |
| `theme`             | `ThemeInput`                     | page theme                | Explicit colors. See below.                                                                                       |
| `colorScheme`       | `'light'` or `'dark'`            | follow the page           | Lock the palette.                                                                                                 |
| `tooltips.activity` | `(activity: Activity) => string` | localized date and count  | Text shown on hover and as the accessible name of a day.                                                          |
| `renderBlock`       | function                         | none                      | Receives the day button and the activity. Return the button, or another element that contains it.                 |
| `view`              | `'flat'` or `'3d'`               | `'flat'`                  | `3d` draws each day as an isometric bar. Days with activity grow to their height over 3 seconds whenever the view, year, or theme changes. |
| `isometricTheme`    | theme name                       | `'green'`                 | Used when `view` is `3d`. `green`, `season`, `south-season`, `night-view`, `night-green`, `rainbow`, `halloween`, `blocks`. |
| `className`         | `string`                         | none                      | Added to the root.                                                                                                |
| `style`             | `CSSProperties`                  | none                      | Added to the inner layout.                                                                                        |

Day names are `'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'`.

## Labels

```ts
type Labels = {
  months?: string[]
  weekdays?: string[]
  totalCount?: string
  legend?: { less?: string; more?: string }
}
```

`months` needs 12 entries, January first. `weekdays` needs 7 entries, Sunday first. Shorter arrays are ignored and the locale names are used.

`totalCount` is used only when `showTotalCount` is set. `{{count}}` becomes the total and `{{year}}` becomes the calendar year. The default template is `{{count}}`.

Legend text defaults to “Less” and “More”. A locale that starts with `zh` uses “较少” and “较多”.

## Theme

Without `theme`, squares use the page `--primary`, `--muted`, `--background`, and `--border` variables, including dark mode.

```tsx
;<CalendarHeatmap
  data={data}
  theme={{
    light: ['#ebedf0', '#1f6feb'],
    dark: ['#161b22', '#39d353'],
  }}
/>
```

- Two colors are the empty color and the busiest color. The levels between them are mixed in OKLCH.
- One color per level, from `minLevel` through `maxLevel`, is used as given.
- Three colors, and a range that crosses zero, are the negative end, the zero color, and the positive end.

Any other length is ignored and the page theme stays in place.

`colorScheme` forces the light or dark list. Omit it and `.dark` on an ancestor selects the dark list.

## Tooltip and click

```tsx
;<CalendarHeatmap
  data={data}
  tooltips={{
    activity: (activity) => `${activity.date}: ${activity.count}`,
  }}
  renderBlock={(block, activity) => (
    <a href={`/day/${activity.date}`}>{block}</a>
  )}
/>
```

Days outside the selected range stay in the grid so the weeks line up, but they are hidden and have no tooltip.
