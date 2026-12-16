export type CameraPresetId = 'hero' | 'front' | 'rear' | 'top' | 'lens' | 'side'

export type StudioTheme = 'light' | 'dark'

export interface CameraPreset {
  id: CameraPresetId
  shortcut: string
  /** Normalized position relative to model radius */
  position: readonly [number, number, number]
  /** Normalized look-at target */
  target: readonly [number, number, number]
}

export interface StudioThemeConfig {
  background: string
  gridColor: string
  gridOpacity: number
  shadowOpacity: number
  exposure: number
  ambientIntensity: number
  keyColor: string
  keyIntensity: number
  keyPosition: readonly [number, number, number]
  fillColor: string
  fillIntensity: number
  rimColor: string
  rimIntensity: number
  envIntensity: number
}

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'hero',
    shortcut: '1',
    position: [-4.7, 2.25, 5.2],
    target: [0, 0, 0.15],
  },
  {
    id: 'front',
    shortcut: '2',
    position: [0, 0.4, 6.6],
    target: [0, 0, 0.15],
  },
  {
    id: 'rear',
    shortcut: '3',
    position: [0.55, 0.9, -6.1],
    target: [0, 0.05, -0.25],
  },
  {
    id: 'top',
    shortcut: '4',
    position: [-0.3, 6.6, 1.7],
    target: [0, 0, 0.15],
  },
  {
    id: 'lens',
    shortcut: '5',
    position: [2.35, 1.0, 4.35],
    target: [0.1, 0, 0.85],
  },
  {
    id: 'side',
    shortcut: '6',
    position: [6.3, 1.22, 1.45],
    target: [0, 0, 0.15],
  },
] as const

export const STUDIO_THEMES: Record<StudioTheme, StudioThemeConfig> = {
  light: {
    background: '#f2f3f5',
    gridColor: '#2d3138',
    gridOpacity: 0.35,
    shadowOpacity: 0.28,
    exposure: 0.5,
    ambientIntensity: 0.6,
    keyColor: '#fffbf2',
    keyIntensity: 2.35,
    keyPosition: [4.8, 5.2, 2.2],
    fillColor: '#f8fafc',
    fillIntensity: 1.1,
    rimColor: '#e2e8f0',
    rimIntensity: 0.95,
    envIntensity: 1.2,
  },
  dark: {
    background: '#0d0e11',
    gridColor: '#3f4450',
    gridOpacity: 0.25,
    shadowOpacity: 0.55,
    exposure: 0.5,
    ambientIntensity: 0.14,
    keyColor: '#dbeafe',
    keyIntensity: 1.9,
    keyPosition: [4.8, 5.2, 2.2],
    fillColor: '#94a3b8',
    fillIntensity: 0.3,
    rimColor: '#93c5fd',
    rimIntensity: 1.2,
    envIntensity: 0.45,
  },
}

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((preset) => preset.id === id) ?? CAMERA_PRESETS[0]
}

export function getStudioTheme(theme: StudioTheme): StudioThemeConfig {
  return STUDIO_THEMES[theme]
}

/**
 * Strips Blender's numeric suffixes (e.g. "Bayonet.002" -> "Bayonet")
 * and detects whether a mesh belongs to the NIKKOR lens or the Z5II body.
 */
export function formatPartInfo(
  rawName: string,
  ancestorNames: readonly string[],
): { name: string; assembly: 'lens' | 'body' } {
  const isLens =
    rawName.toUpperCase().includes('NIKKOR') ||
    ancestorNames.some(
      (name) =>
        name === 'LensAssembly' || name.toUpperCase().includes('NIKKOR'),
    )

  const cleaned = rawName
    .replace(/\.\d+$/, '')
    .replace(/_/g, ' ')
    .trim()

  return {
    name: cleaned || (isLens ? 'NIKKOR Z 24-200mm' : 'Nikon Z5II'),
    assembly: isLens ? 'lens' : 'body',
  }
}
