# Image lightbox architecture

`@camlife/image-lightbox` follows the workspace package layout in `docs/agent/architecture.md`. This file records the seams inside this package.

The public interface is `ImageLightbox` and `ImageLightboxSlide`, exported from `src/index.ts`. A slide is a `src`, an `alt`, and an optional `fullSrc`. The preview stays on screen until the sharper image has loaded. The optional `footer` is opaque React content. The package does not know about photo records, ratings, maps, or translations, and it does not import the Next.js application.

`src/model/session.ts` owns the viewer session: the next and previous index, wheel zoom, double-click zoom, pan, and swipe. Those functions return the next value. They do not touch the DOM. `src/model/display.ts` chooses which URL is visible. Tests live next to these files.

`src/ui/image-lightbox.tsx` owns the dialog, the image, the buttons, pointer listeners, and the footer slot. It calls the session functions and writes React state. A new slide source returns the view to rest. Replacing the preview with `fullSrc` does not.

Add a new gesture or index rule in `src/model/session.ts` with a test. Add a new control or slide presentation in `src/ui/`. Keep icons and other package-only dependencies in this package's `package.json`.
