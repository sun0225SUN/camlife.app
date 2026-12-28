# Image lightbox API

Import the component and its slide type from `@camlife/image-lightbox`.

```tsx
import { ImageLightbox, type ImageLightboxSlide } from '@camlife/image-lightbox'
```

## ImageLightboxSlide

| Field     | Type     | Required | Meaning                                                                |
| --------- | -------- | -------- | ---------------------------------------------------------------------- |
| `src`     | `string` | yes      | Image shown immediately. Object URLs are allowed.                      |
| `alt`     | `string` | yes      | Accessible name. An empty string becomes "Photo".                      |
| `fullSrc` | `string` | no       | Sharper image. It replaces `src` only after the browser has loaded it. |

## ImageLightbox

```tsx
;<ImageLightbox
  slides={slides}
  index={index}
  onIndexChange={setIndex}
  onClose={close}
  footer={info}
/>
```

| Prop            | Type                            | Required | Meaning                                                      |
| --------------- | ------------------------------- | -------- | ------------------------------------------------------------ |
| `slides`        | `readonly ImageLightboxSlide[]` | yes      | Images in order. An index outside this list renders nothing. |
| `index`         | `number`                        | yes      | Current slide. The caller stores it.                         |
| `onIndexChange` | `(index: number) => void`       | yes      | Next index from a button, arrow key, or swipe.               |
| `onClose`       | `() => void`                    | yes      | Close button or cancel. The dialog does not unmount itself.  |
| `footer`        | `ReactNode`                     | no       | Bottom content. Visible from the `md` breakpoint up.         |

The image is a plain `img`. This package is not a Next.js module. `src` stays visible while `fullSrc` downloads. The current slide and its neighbors start that download. Zoom stays put when the sharper image replaces the preview.

## Gestures

Zoom stays between 1 and 4. The wheel changes it by 0.25. A double-click sets zoom to 2, or back to 1 when it is already above 1, and clears the pan.

Dragging updates the pan only while zoom is above 1. At zoom 1, a horizontal swipe moves one slide. The swipe must travel more than 64 pixels and stay more horizontal than vertical. The index does not wrap. A new `src` resets zoom to 1 and pan to zero.
