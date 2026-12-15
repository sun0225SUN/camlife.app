import { cn } from '@/shared/lib/cn'

// The Photos toolbar material. A solid fill is the fallback when the browser
// cannot blur; the translucent fill is what actually frosts whatever is behind.
const frostedMaterial = cn(
  'bg-background border border-black/10 shadow-xs backdrop-blur-xl backdrop-saturate-150',
  'dark:border-white/10 dark:bg-[#3c3c3c] dark:shadow-[inset_0_1px_1px_#ffffff1a,0_1px_2px_#0003]',
  'supports-[backdrop-filter:blur(1px)]:bg-background/75 supports-[backdrop-filter:blur(1px)]:dark:bg-[#3c3c3c]/80',
)

// A lighter tint lets the scrolling photos show through the full-width toolbar.
export const frostedToolbar = cn(
  frostedMaterial,
  'border-0 shadow-none backdrop-blur-md backdrop-saturate-100 dark:shadow-none',
  'from-background/70 bg-linear-to-r via-transparent via-25% to-transparent dark:from-black/50',
  'supports-[backdrop-filter:blur(1px)]:bg-background/55 supports-[backdrop-filter:blur(1px)]:dark:bg-[#303030]/40',
)

/** A capsule: toolbar groups, icon buttons, search. */
export const frostedPill = cn(frostedMaterial, 'rounded-full')

/** A floating sheet: menus and small notices. Same material, looser corners. */
export const frostedPanel = cn(
  frostedMaterial,
  'text-popover-foreground rounded-xl ring-0',
)

// A wash, not a new opaque fill. An opaque hover would hide the blur.
export const frostedHover = 'hover:bg-black/5 dark:hover:bg-white/10'

/** Icons that share one capsule: a light wash, and a slightly stronger on-state. */
export const frostedIndicator = 'bg-black/10 dark:bg-white/15'
export const frostedHighlight = 'bg-black/5 dark:bg-white/10'

export const frostedSegments = cn(
  '[&_button]:rounded-full',
  '[&_button]:hover:bg-black/5 dark:[&_button]:hover:bg-white/10',
  '[&_button[aria-pressed=true]]:bg-black/10 dark:[&_button[aria-pressed=true]]:bg-white/15',
  '[&_button[aria-pressed=true]]:text-foreground',
)

/** A menu sheet whose highlighted row is the same wash as a toolbar segment. */
export const frostedMenu = cn(
  frostedPanel,
  'p-1.5',
  '[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:rounded-lg',
  '[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:focus:bg-black/5',
  '[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:data-highlighted:bg-black/5',
  'dark:[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:focus:bg-white/10',
  'dark:[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:data-highlighted:bg-white/10',
  '[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:focus:text-foreground',
  'dark:[&_[data-slot=dropdown-menu-item]:not([data-variant=destructive]),&_[data-slot=dropdown-menu-checkbox-item],&_[data-slot=dropdown-menu-radio-item],&_[data-slot=dropdown-menu-sub-trigger]]:focus:text-white',
)
