export type ImageLightboxSlide = {
  src: string
  alt: string
  /** Sharper image. It replaces `src` only after the browser has loaded it. */
  fullSrc?: string
}
