# Calendar heatmap

[中文](./README_zh.md)

`@camlife/calendar-heatmap` draws a year of activity as a grid of days. Each square is one date. Its shade shows how much happened that day.

The dashboard overview uses it for photos added during the year. The package itself does not know about photos. You pass dates and counts.

## Install

The package is a Bun workspace. The app already depends on it:

```ts
import { CalendarHeatmap } from '@camlife/calendar-heatmap'
```

Import the package by name. Do not import a file inside `packages/calendar-heatmap` by relative path.

## A calendar

```tsx
const data = [
  { date: '2024-06-02', count: 3 },
  { date: '2024-06-18', count: 1 },
]

export function Activity() {
  return <CalendarHeatmap data={data} year={2024} />
}
```

`date` is a `yyyy-MM-dd` string. `count` is how much happened that day. Days you omit are drawn as zero. The package turns counts into levels from 0 to 4, unless you set `level` yourself.

Pass `year` to show that whole year. Omit `year` and the calendar runs from the earliest date in `data` to the latest.

## What you can change

- Colors follow the page theme. Pass `theme` when a calendar needs its own palette.
- `labels` and `locale` change month names, weekday names, the legend, and the total line.
- `weekStart` chooses which weekday is the first row. Sunday is the default.
- `blockSize`, `blockMargin`, and `blockRadius` set the square geometry. Leave `blockSize` empty and the squares grow with the container.
- `loading` draws an empty pulsing grid.
- `tooltips.activity` replaces the default date and count tooltip.
- `renderBlock` wraps a day when it should be a link or carry a click handler.

The prop list, defaults, and level rules are in [api.md](./docs/en/api.md). The Chinese introduction is [README_zh.md](./README_zh.md). The package layout is in [architecture.md](./docs/architecture.md).
