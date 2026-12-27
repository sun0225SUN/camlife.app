import { expect, it } from 'vitest'
import { imageMediaType, photoInfoPrompt, photoInfoSchema } from './photo-info'

it('asks for a short Chinese caption and includes a known place', () => {
  const prompt = photoInfoPrompt({
    fileName: 'IMG_001.jpg',
    place: 'Dali, Yunnan',
  })

  expect(prompt).toContain('中文标题和描述')
  expect(prompt).toContain('已知拍摄地点：Dali, Yunnan')
  expect(prompt).toContain('IMG_001.jpg')
})

it('tells the model not to invent a place when none is known', () => {
  expect(photoInfoPrompt({ fileName: 'a.jpg' })).toContain('不要编造地点或人名')
})

it('reads the image type from the file extension', () => {
  expect(
    imageMediaType('https://assets.camlife.app/files/photo_compressed.jpg?x=1'),
  ).toBe('image/jpeg')
  expect(imageMediaType('https://assets.camlife.app/files/photo.webp')).toBe(
    'image/webp',
  )
})

it('accepts a short caption and rejects an empty title', () => {
  expect(
    photoInfoSchema.parse({ title: ' 蓝调 ', description: '天刚暗。' }),
  ).toEqual({
    title: '蓝调',
    description: '天刚暗。',
  })
  expect(() =>
    photoInfoSchema.parse({ title: '   ', description: '' }),
  ).toThrow()
})
