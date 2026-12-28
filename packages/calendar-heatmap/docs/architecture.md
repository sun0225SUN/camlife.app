# Calendar heatmap architecture

`@camlife/calendar-heatmap` follows the workspace package layout in `docs/agent/architecture.md`. This file records the seams inside this package.

The public interface is `CalendarHeatmap` and the types in `src/types.ts`, re-exported from `src/index.ts`. Callers pass dates and counts. The package does not know about photos, the dashboard, or translations.

`src/model/calendar.ts` turns activities into week columns. It owns ISO dates, the visible range, level derivation, and month-label columns. `src/model/theme.ts` turns a theme into CSS variables. `src/model/labels.ts` owns the default weekday set, the Less/More legend, and `{{count}}` / `{{year}}` replacement. Tests live next to these files.

`src/ui/calendar-heatmap.tsx` draws that result and imports `calendar-heatmap.css`. `renderBlock` stays here because it wraps the day button. `view="3d"` draws the same weeks as isometric bars in `src/ui/isometric-calendar.tsx`. Bar height, face colors, and the seven themes live in `src/model/isometric.ts`.

Add a new calculation under `src/model/` and cover it with a test there. Add a new visual piece under `src/ui/`. Leave `src/index.ts` unchanged unless a caller must name the new type.
