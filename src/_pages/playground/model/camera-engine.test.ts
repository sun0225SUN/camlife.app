import { describe, expect, it } from 'vitest'
import {
  buildLiveViewFilter,
  createInitialCameraState,
  formatEv,
  resolveCameraControl,
} from './camera-engine'

describe('Nikon Z5II camera engine', () => {
  it('boots powered on in Aperture Priority mode by default', () => {
    const state = createInitialCameraState()
    expect(state.poweredOn).toBe(true)
    expect(state.mode).toBe('A')
    expect(state.screenMode).toBe('live')
    expect(state.whiteBalance).toBe('AUTO1')
    expect(state.focusMode).toBe('AF-S')
    expect(state.bootingUntil).toBe(0)
  })

  it('maps GLB physical button, joystick, Fn1/Fn2, and dial meshes to Nikon Z5II controls', () => {
    expect(resolveCameraControl('Shutter')).toBe('shutter')
    expect(resolveCameraControl('Power')).toBe('power')
    expect(resolveCameraControl('Lever')).toBe('power')
    expect(resolveCameraControl('PC.001')).toBe('picture-control')
    expect(resolveCameraControl('ISO.001')).toBe('iso')
    expect(resolveCameraControl('±.001')).toBe('ev')
    expect(resolveCameraControl('Wheel')).toBe('mode-dial')
    expect(resolveCameraControl('Wheel.001')).toBe('main-dial')
    expect(resolveCameraControl('Wheel.002')).toBe('sub-dial')
    expect(resolveCameraControl('AF-ON.001')).toBe('af-on')
    expect(resolveCameraControl('Fn.001')).toBe('fn1')
    expect(resolveCameraControl('Fn')).toBe('fn2')
    expect(resolveCameraControl('Object.001')).toBe('sub-selector')
    expect(resolveCameraControl('Texture.004')).toBe('sub-selector')
    expect(resolveCameraControl('Object')).toBe('dpad-ring')
    expect(resolveCameraControl('Release')).toBe('lens-release')
    expect(resolveCameraControl('EVF')).toBe('evf')
    expect(resolveCameraControl('DISP')).toBe('disp')
    expect(resolveCameraControl('i.001')).toBe('i-menu')
    expect(resolveCameraControl('>.001')).toBe('playback')
    expect(resolveCameraControl('LCD')).toBe('lcd')
    expect(resolveCameraControl('Hinge')).toBe('screen-hinge')
    expect(resolveCameraControl('Wheel001')).toBe('main-dial')
    expect(resolveCameraControl('Wheel002')).toBe('sub-dial')
    expect(resolveCameraControl('Zoom_ring_•_flutes')).toBe('zoom-ring')
    expect(resolveCameraControl('0002', ['ZoomRingGroup'])).toBe('zoom-ring')
    expect(resolveCameraControl('Knurl001', ['MainDialGroup'])).toBe(
      'main-dial',
    )
    expect(resolveCameraControl('Unibody')).toBeNull()
    expect(resolveCameraControl('Barrel core')).toBeNull()
  })

  it('formats EV steps and builds combined Picture Control + White Balance filters', () => {
    expect(formatEv(0)).toBe('0.0')
    expect(formatEv(3)).toBe('+1.0')
    expect(formatEv(-2)).toBe('-0.7')
    expect(buildLiveViewFilter('SD', 0)).toBe('none')
    expect(buildLiveViewFilter('MC', 3, 'CLOUDY')).toContain('grayscale(1)')
    expect(buildLiveViewFilter('MC', 3, 'CLOUDY')).toContain('sepia(0.16)')
    expect(buildLiveViewFilter('MC', 3, 'CLOUDY')).toContain('brightness(1.24)')
  })
})

it('resolves rear control faces, studs, and lever independently of REC', () => {
  expect(resolveCameraControl('SelectorRim007')).toBe('dpad-ring')
  expect(resolveCameraControl('Joystick.017')).toBe('sub-selector')
  expect(resolveCameraControl('PhotoVideoLever002')).toBe('capture-selector')
  expect(resolveCameraControl('Record')).toBe('record')
})

it('keeps the DISP center separate from the rotating collar and zoom-out icon', () => {
  expect(resolveCameraControl('DISP001')).toBe('disp')
  expect(resolveCameraControl('PhotoVideoCollar001')).toBe('capture-selector')
  expect(resolveCameraControl('–003')).toBe('zoom-out')
  expect(resolveCameraControl('Help')).toBeNull()
})

it('opens the vari-angle display from either surface of its finger recess', () => {
  expect(resolveCameraControl('Screen_recess')).toBe('screen-hinge')
  expect(resolveCameraControl('Recess_floor')).toBe('screen-hinge')
  expect(resolveCameraControl('Mode_marking')).toBeNull()
})
