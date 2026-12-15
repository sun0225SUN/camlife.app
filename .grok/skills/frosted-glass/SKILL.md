---

name: frosted-glass
description: Use the project's frosted-glass material on Camlife Photos chrome and menus. Use whenever the user mentions 毛玻璃, frosted glass, glassmorphism, toolbar capsules, photo menus, or restyling buttons, search, or dropdowns in the photo library. Also use when adding a new control to the Photos toolbar, inspector actions, map overlays, or a photo dropdown. Do not use it for the Photos sidebar location list, the photo grid, or a third-party liquid-glass kit.
---

# Frosted glass

Photos chrome has one material. Read [docs/agent/frosted-glass.md](../../../docs/agent/frosted-glass.md) before changing it. The classes are `@/shared/ui/frosted`: `frostedPill`, `frostedPanel`, `frostedHover`.

The source of the look is the toolbar capsules: hairline border, `#3c3c3c` in dark mode, an inset top highlight, and a backdrop blur so a menu frosts the photos behind it. Change the look in `src/shared/ui/frosted/frosted.ts` only. A call site passes the export plus layout. It does not restate the blur, the fill, or the highlight.

Toolbar controls are 36px (`h-9`, a round toggle is `size-9`). Separate frosted surfaces keep `gap-2` (8px). Cancel that gap with a negative margin only when the slot is collapsed to zero width. A visible control with no gap reads as one melted shape.

Hover and the on-state are a translucent wash (`frostedHover`, `frostedSegments`, `frostedMenu`). An opaque `bg-accent` or a solid gray covers the blur and looks like a second button. A checked menu row is marked by its check, not by a resting fill.

## Apply it

- A single control or a search field gets `frostedPill`. Add `frostedHover` when that control is the surface.
- Several actions that belong together sit in one `frostedPill` with `frostedSegments`. Inner buttons stay `variant="ghost"`. The pressed one sets `aria-pressed`.
- A dropdown gets `frostedMenu` on the popup, not `frostedPanel` and not the default popover fill. Keep the menu's own items, checks, and keyboard behavior.
- A notice that is not a menu gets `frostedPanel`. Map chips use the same exports.

## Leave it off

The sidebar location list in `PhotosSidebar` stays flat: transparent rows, a solid selected row, blue icons. Do not frost Library, Collections, Map, Albums, Favorites, or Recents.

Do not frost the photo grid or a dialog pane. A pressed state that means something (favorite, reject, the main submit) keeps `default` or `destructive`.

Do not add the liquid-glass kit, a shader, or a second backdrop recipe. If a new control needs a different shape, add a shape next to `frostedPill` in the frosted module and name it in the doc.
