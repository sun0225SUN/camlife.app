# Frosted glass

Photos chrome uses one frosted material. The classes live in [`src/shared/ui/frosted`](../../src/shared/ui/frosted/frosted.ts). Import them from `@/shared/ui/frosted`. Do not copy the blur, fill, border, or shadow into a call site.

| Export            | Use                                                                         |
| ----------------- | --------------------------------------------------------------------------- |
| `frostedToolbar` | A full-width toolbar backdrop over scrolling photos. |
| `frostedPill`     | A capsule: a toolbar group, an icon button, a search field, a small action. |
| `frostedPanel`    | A floating sheet that is not a menu, such as a notice over the map.         |
| `frostedMenu`     | A dropdown. Same sheet as `frostedPanel`, plus the row highlight.           |
| `frostedHover`    | Hover wash for a control that is itself the frosted surface.                |
| `frostedHighlight`, `frostedIndicator` | Moving hover and selected surfaces inside a segmented control. |
| `frostedSegments` | Hover and pressed wash for the icon buttons inside one shared capsule.      |

The material is a hairline border, a dark or light fill, an inset top highlight, and `backdrop-blur`. Browsers without `backdrop-filter` keep the solid fill.

Toolbar controls are 36px tall (`h-9`, a round toggle is `size-9`). Two frosted surfaces keep `gap-2`. A negative margin may cancel that gap only while a slot is collapsed to zero width, so a hidden sidebar toggle does not leave a hole. While the toggle is visible, leave the gap alone.

Hover and the pressed segment are a translucent wash from `frostedHover`, `frostedSegments`, or `frostedMenu`. A checked menu row keeps its checkmark and does not wear a second fill. Do not paint `bg-accent` or another opaque color over the blur.

## Where it goes

Put it on controls that float over the library: the toolbar, search, map chips, the empty-library action, inspector actions that are not showing a selected state, and photo menus.

A group of actions shares one surface. The inner buttons stay plain and only change their own hover. Two separate controls stay apart; do not nest a pill inside a pill.

## Where it stays off

- The Photos sidebar location list. Those rows are flat. The selected row uses its own fill. The sidebar header toggle is a control, so it keeps the pill.
- The photo grid, filmstrip, columns, and list. Content is not chrome.
- A selected or destructive state. Pick, reject, and a primary submit keep their own color so the state stays obvious.
- A dialog or inspector pane. Frost the buttons and menus, not the form surface.
- Anything outside the photo library, unless that surface is the same kind of floating control.

Agents follow [`.agents/skills/frosted-glass/SKILL.md`](../../.agents/skills/frosted-glass/SKILL.md).
