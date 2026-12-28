import type { ImageLightboxSlide } from '../types'

export function fullSource(slide: ImageLightboxSlide | undefined) {
  if (!slide?.fullSrc || slide.fullSrc === slide.src) return undefined
  return slide.fullSrc
}

export function shownSource(slide: ImageLightboxSlide, fullReady: boolean) {
  const full = fullSource(slide)
  if (full && fullReady) return full
  return slide.src
}
