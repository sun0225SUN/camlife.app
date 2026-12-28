# Image lightbox

[中文](./README_zh.md)

`@camlife/image-lightbox` opens a list of images in a dialog. The caller owns the list and the current index. The package turns that index into the picture on screen, and reports the next index or a close. It shows `src` at once. When `fullSrc` is set, that sharper file replaces the preview only after it has loaded.

The public gallery and the dashboard activity popover both use it. The package itself does not know about photos. You pass slides.

## Install

The package is a Bun workspace. The app already depends on it:

```ts
import { ImageLightbox } from '@camlife/image-lightbox'
```

Import the package by name. Do not import a file inside `packages/image-lightbox` by relative path.

## A viewer

```tsx
;<ImageLightbox
  slides={[
    { src: photo.url, alt: photo.title },
    { src: next.url, alt: next.title },
  ]}
  index={index}
  onIndexChange={setIndex}
  onClose={() => setIndex(null)}
/>
```

`slides` is the list. `index` selects the current slide. `onIndexChange` receives the next index. `onClose` runs from the close button and from Escape. `footer` is optional content pinned to the bottom of the dialog on wide screens.

Arrow keys, the side buttons, and a horizontal swipe move between slides. The swipe stops at either end. The wheel and a double-click zoom the current image. Dragging pans only while the image is zoomed in. Changing the current `src` returns the image to its original size.

The prop list and gesture rules are in [api.md](./docs/en/api.md). The Chinese introduction is [README_zh.md](./README_zh.md). The package layout is in [architecture.md](./docs/architecture.md).
