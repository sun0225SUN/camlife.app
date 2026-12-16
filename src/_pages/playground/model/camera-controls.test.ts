import { describe, expect, it } from 'vitest'
import {
  changeSetting,
  lensPose,
  playbackControl,
  turnExposureDial,
} from './camera-controls'
import { type CapturedPhoto, createInitialCameraState } from './camera-engine'

const s = createInitialCameraState()
describe('Z5II controls', () => {
  it('aligns the two mount marks before the lens travels', () => {
    expect(lensPose(0)).toEqual({ angle: -0, extension: 0 })
    expect(lensPose(0.46).angle).toBeCloseTo(-Math.atan2(25, 24))
    expect(lensPose(0.46).extension).toBe(0)
    expect(lensPose(0.8).angle).toBe(lensPose(1).angle)
    expect(lensPose(1).extension).toBe(16)
  })
  it('separates command dials and optical zoom', () => {
    const manual = turnExposureDial({ ...s, mode: 'M' }, true, 1)
    expect(manual.shutterIndex).toBe(s.shutterIndex + 1)
    expect(manual.apertureIndex).toBe(s.apertureIndex)
    expect(manual.focalLength).toBe(s.focalLength)
    expect(turnExposureDial(manual, false, 1).apertureIndex).toBe(1)
    expect(turnExposureDial(s, true, 1).shutterIndex).toBe(s.shutterIndex)
    expect(turnExposureDial({ ...s, mode: 'S' }, false, 1).apertureIndex).toBe(
      0,
    )
  })
  it('does not change other settings for read-only menu items', () => {
    expect(changeSetting(s, 'Storage folder')).toBe(s)
    expect(changeSetting(s, 'Image quality').quality).toBe('NORMAL')
  })
  const photo: CapturedPhoto = {
    id: 'one',
    filename: 'one.jpg',
    dataUrl: '',
    capturedAt: 0,
    mode: 'A',
    shutter: '1/250',
    aperture: 4,
    iso: 400,
    ev: 0,
    pictureControl: 'SD',
    whiteBalance: 'AUTO1',
  }
  const album = { ...s, photos: [photo, { ...photo, id: 'two' }] }
  it('navigates thumbnails, full frame and zoom separately', () => {
    let a = album
    for (const count of [4, 9, 72]) {
      a = playbackControl(a, 'zoom-out')
      expect(a.thumbnails).toBe(count)
    }
    a = playbackControl(a, 'dpad-right')
    expect(a.playbackIndex).toBe(1)
    a = playbackControl(a, 'ok')
    expect(a.thumbnails).toBe(1)
    a = playbackControl(playbackControl(a, 'zoom-in'), 'dpad-left')
    expect(a.playbackIndex).toBe(1)
    expect(a.playbackCenter.x).toBeLessThan(0.5)
  })
  it('protects the selected image against menu deletion', () => {
    const a = playbackControl(album, 'release-mode')
    expect(changeSetting(a, 'Delete').pendingDelete).toBe(false)
    expect(
      changeSetting(playbackControl(a, 'release-mode'), 'Delete').pendingDelete,
    ).toBe(true)
  })
})
