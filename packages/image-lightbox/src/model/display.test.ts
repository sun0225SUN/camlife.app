import { expect, it } from 'vitest'
import { fullSource, shownSource } from './display'

const slide = {
  src: 'https://files.example/small.jpg',
  alt: 'Harbor',
  fullSrc: 'https://files.example/full.jpg',
}

it('shows the preview until the full image is ready', () => {
  expect(shownSource(slide, false)).toBe(slide.src)
  expect(shownSource(slide, true)).toBe(slide.fullSrc)
})

it('ignores a full image that is the same as the preview', () => {
  const same = { src: slide.src, alt: slide.alt, fullSrc: slide.src }
  expect(fullSource(same)).toBeUndefined()
  expect(shownSource(same, true)).toBe(slide.src)
})
