import { expect, it } from 'vitest'
import { photoObjectKey, prefixedKey, publicObjectUrl } from './key'

it('keeps a short file extension on the object key', () => {
  expect(photoObjectKey('photo-1', 'Harbor.JPEG')).toBe('photos/photo-1.jpeg')
  expect(photoObjectKey('photo-1', 'no-extension')).toBe('photos/photo-1')
  expect(photoObjectKey('photo-1', 'bad.toolongext')).toBe('photos/photo-1')
})

it('joins the optional prefix and public base without duplicate slashes', () => {
  expect(prefixedKey('camlife/', 'photos/1.jpg')).toBe('camlife/photos/1.jpg')
  expect(prefixedKey(undefined, 'photos/1.jpg')).toBe('photos/1.jpg')
  expect(
    publicObjectUrl('https://files.example/', 'camlife/photos/1.jpg'),
  ).toBe('https://files.example/camlife/photos/1.jpg')
})
