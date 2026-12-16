import { describe, expect, it } from 'vitest'
import {
  CAMERA_PRESETS,
  formatPartInfo,
  getCameraPreset,
  getStudioTheme,
} from './camera-presets'

describe('playground camera presets and part formatting', () => {
  it('returns matching camera presets and light/dark studio themes', () => {
    expect(CAMERA_PRESETS).toHaveLength(6)
    expect(getCameraPreset('side').position[0]).toBeGreaterThan(0)
    expect(formatPartInfo('Mount shroud', ['LensAssembly']).assembly).toBe(
      'lens',
    )
    expect(getCameraPreset('lens').shortcut).toBe('5')
    expect(getStudioTheme('light').background).toBe('#f2f3f5')
    expect(getStudioTheme('light').exposure).toBe(0.5)
    expect(getStudioTheme('dark').background).toBe('#0d0e11')
    expect(getStudioTheme('dark').exposure).toBe(0.5)
  })

  it('cleans Blender mesh suffixes and classifies lens vs body assemblies', () => {
    expect(
      formatPartInfo('Zoom ring • flutes.002', ['NIKKOR • 24 mm']),
    ).toEqual({
      name: 'Zoom ring • flutes',
      assembly: 'lens',
    })

    expect(formatPartInfo('Shutter_housing.001', ['Scene'])).toEqual({
      name: 'Shutter housing',
      assembly: 'body',
    })

    expect(formatPartInfo('', [])).toEqual({
      name: 'Nikon Z5II',
      assembly: 'body',
    })
  })
})
