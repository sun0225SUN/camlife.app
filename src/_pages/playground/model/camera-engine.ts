export type ShootingMode = 'AUTO' | 'P' | 'S' | 'A' | 'M' | 'U1' | 'U2' | 'U3'
export type DisplayMode = 'standard' | 'grid' | 'level' | 'clean'
export type ReleaseMode = 'S' | 'CL' | 'CH' | 'TIMER'
export type ScreenMode = 'live' | 'playback' | 'imenu' | 'menu'
export type PictureControlId = 'SD' | 'NL' | 'VI' | 'MC' | 'DP' | 'FC'
export type WhiteBalanceId =
  | 'AUTO1'
  | 'DAYLIGHT'
  | 'CLOUDY'
  | 'TUNGSTEN'
  | 'SHADE'
export type FocusModeId = 'AF-S' | 'AF-C' | 'MF'
export type MenuTabId =
  | 'photo'
  | 'video'
  | 'custom'
  | 'playback'
  | 'setup'
  | 'network'
  | 'mymenu'

export const MENU_TABS: readonly { id: MenuTabId; title: string }[] = [
  { id: 'photo', title: 'PHOTO SHOOTING MENU' },
  { id: 'video', title: 'VIDEO RECORDING MENU' },
  { id: 'custom', title: 'CUSTOM SETTINGS MENU' },
  { id: 'playback', title: 'PLAYBACK MENU' },
  { id: 'setup', title: 'SETUP MENU' },
  { id: 'network', title: 'NETWORK MENU' },
  { id: 'mymenu', title: 'MY MENU' },
] as const

export type CameraControlId =
  | 'shutter'
  | 'power'
  | 'capture-selector'
  | 'record'
  | 'iso'
  | 'ev'
  | 'picture-control'
  | 'mode-dial'
  | 'main-dial'
  | 'sub-dial'
  | 'zoom-ring'
  | 'disp'
  | 'af-on'
  | 'sub-selector'
  | 'fn1'
  | 'fn2'
  | 'lens-release'
  | 'evf'
  | 'i-menu'
  | 'menu'
  | 'playback'
  | 'delete'
  | 'release-mode'
  | 'zoom-in'
  | 'zoom-out'
  | 'ok'
  | 'dpad-up'
  | 'dpad-down'
  | 'dpad-left'
  | 'dpad-right'
  | 'dpad-ring'
  | 'screen-hinge'
  | 'lcd'

export interface PictureControlPreset {
  id: PictureControlId
  label: string
  filter: string
}

export interface WhiteBalancePreset {
  id: WhiteBalanceId
  shortLabel: string
  filter: string
}

export interface CapturedPhoto {
  id: string
  filename: string
  protected?: boolean
  dataUrl: string
  capturedAt: number
  mode: ShootingMode
  shutter: string
  aperture: number
  iso: number
  ev: number
  pictureControl: PictureControlId
  whiteBalance: WhiteBalanceId
}

export interface NikonCameraState {
  poweredOn: boolean
  mode: ShootingMode
  shutterIndex: number
  apertureIndex: number
  focalLength: number // 24..200mm (NIKKOR Z 24-200mm zoom ring -> telescopes barrel)
  lensReleased: boolean
  videoMode: boolean
  liveZoom: number
  thumbnails: 1 | 4 | 9 | 72
  playbackInfo: number
  playbackCenter: { x: number; y: number }
  imageSize: 'L' | 'M' | 'S'
  quality: 'FINE' | 'NORMAL' | 'BASIC'
  area: 'Single' | 'Wide' | 'Auto'
  airplane: boolean
  metering: 'Matrix' | 'Center' | 'Spot'
  vibrationReduction: boolean
  videoRate: '30p' | '60p'
  mic: 'Auto' | 'Off'
  tone: 'SDR' | 'HLG'
  isoIndex: number
  evStep: number // -9..+9 (in 1/3 EV steps -> -3.0..+3.0)
  pictureControl: PictureControlId
  whiteBalance: WhiteBalanceId
  focusMode: FocusModeId
  aeAfLocked: boolean
  displayMode: DisplayMode
  releaseMode: ReleaseMode
  screenMode: ScreenMode
  screenFlipped: boolean
  silentShutter: boolean
  isRecording: boolean
  recordStartedAt: number | null
  focusPoint: { x: number; y: number } // normalized 0.15..0.85
  afLockedUntil: number
  shutterFlashUntil: number
  bootingUntil: number
  selfTimerSeconds: number | null
  pendingDelete: boolean
  menuTabIndex: number
  iMenuIndex: number
  menuIndex: number
  modeDialStep: number
  mainDialStep: number
  subDialStep: number
  photos: CapturedPhoto[]
  playbackIndex: number
  playbackZoom: number
  lastActionLabel: string | null
}

export const SHOOTING_MODES: readonly ShootingMode[] = [
  'AUTO',
  'P',
  'S',
  'A',
  'M',
  'U1',
  'U2',
  'U3',
] as const

export const SHUTTER_SPEEDS = [
  '1/8000',
  '1/4000',
  '1/2000',
  '1/1000',
  '1/500',
  '1/250',
  '1/125',
  '1/60',
  '1/30',
  '1/15',
  '1/8',
  '1/4',
  '1/2',
  '1"',
  '2"',
  '4"',
  '8"',
  '15"',
  '30"',
] as const

export const APERTURES = [
  4.0, 4.5, 5.0, 5.6, 6.3, 7.1, 8.0, 9.0, 11, 13, 16, 22,
] as const

export const ISO_VALUES = [100, 200, 400, 800, 1600, 3200, 6400, 12800] as const

export const DISPLAY_MODES: readonly DisplayMode[] = [
  'standard',
  'grid',
  'level',
  'clean',
] as const

export const RELEASE_MODES: readonly ReleaseMode[] = [
  'S',
  'CL',
  'CH',
  'TIMER',
] as const

export const FOCUS_MODES: readonly FocusModeId[] = [
  'AF-S',
  'AF-C',
  'MF',
] as const

export const PICTURE_CONTROLS: readonly PictureControlPreset[] = [
  { id: 'SD', label: 'Standard', filter: 'none' },
  { id: 'NL', label: 'Neutral', filter: 'contrast(0.92) saturate(0.88)' },
  { id: 'VI', label: 'Vivid', filter: 'contrast(1.16) saturate(1.38)' },
  { id: 'MC', label: 'Monochrome', filter: 'grayscale(1) contrast(1.08)' },
  {
    id: 'DP',
    label: 'Deep Tone Mono',
    filter: 'grayscale(1) contrast(1.32) brightness(0.92)',
  },
  {
    id: 'FC',
    label: 'Film Classic',
    filter: 'sepia(0.22) contrast(1.08) saturate(1.12)',
  },
] as const

export const WHITE_BALANCES: readonly WhiteBalancePreset[] = [
  { id: 'AUTO1', shortLabel: 'AUTO1', filter: 'none' },
  { id: 'DAYLIGHT', shortLabel: '5200K', filter: 'sepia(0.08) saturate(1.06)' },
  { id: 'CLOUDY', shortLabel: '6000K', filter: 'sepia(0.16) saturate(1.08)' },
  {
    id: 'TUNGSTEN',
    shortLabel: '3000K',
    filter: 'hue-rotate(-14deg) saturate(0.92)',
  },
  { id: 'SHADE', shortLabel: '8000K', filter: 'sepia(0.24) saturate(1.12)' },
] as const

export function getPictureControl(id: PictureControlId): PictureControlPreset {
  return (
    PICTURE_CONTROLS.find((preset) => preset.id === id) ?? PICTURE_CONTROLS[0]
  )
}

export function getWhiteBalance(id: WhiteBalanceId): WhiteBalancePreset {
  return WHITE_BALANCES.find((preset) => preset.id === id) ?? WHITE_BALANCES[0]
}

export function formatEv(evStep: number): string {
  const value = evStep / 3
  if (evStep === 0) return '0.0'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(1)}`
}

export function createInitialCameraState(): NikonCameraState {
  return {
    poweredOn: true,
    mode: 'A',
    shutterIndex: 5, // 1/250
    apertureIndex: 0, // f/4.0
    focalLength: 24, // 24mm wide
    lensReleased: false,
    videoMode: false,
    liveZoom: 1,
    thumbnails: 1,
    playbackInfo: 0,
    playbackCenter: { x: 0.5, y: 0.5 },
    imageSize: 'L',
    quality: 'FINE',
    area: 'Single',
    airplane: false,
    metering: 'Matrix',
    vibrationReduction: true,
    videoRate: '30p',
    mic: 'Auto',
    tone: 'SDR',
    isoIndex: 2, // ISO 400
    evStep: 0,
    pictureControl: 'SD',
    whiteBalance: 'AUTO1',
    focusMode: 'AF-S',
    aeAfLocked: false,
    displayMode: 'standard',
    releaseMode: 'S',
    screenMode: 'live',
    screenFlipped: false,
    silentShutter: false,
    isRecording: false,
    recordStartedAt: null,
    focusPoint: { x: 0.5, y: 0.5 },
    afLockedUntil: 0,
    shutterFlashUntil: 0,
    bootingUntil: 0,
    selfTimerSeconds: null,
    pendingDelete: false,
    menuTabIndex: 0,
    iMenuIndex: 0,
    menuIndex: 0,
    modeDialStep: 3, // 'A'
    mainDialStep: 4, // '1/250'
    subDialStep: 0, // 'f/4.0'
    photos: [],
    playbackIndex: 0,
    playbackZoom: 1,
    lastActionLabel: null,
  }
}

/**
 * Maps a clicked Three.js mesh name (and its ancestor group names) from `nikon-z5ii.glb`
 * to a physical Nikon Z5II control. Handles both raw Blender names (`Wheel.001`, `Zoom sleeve`)
 * and Three.js GLTFLoader sanitized names (`Wheel001`, `Zoom_sleeve`).
 */
export function resolveCameraControl(
  rawMeshName: string,
  ancestorNames: readonly string[] = [],
): CameraControlId | null {
  // 1. Ancestor group checks first — 100% reliable for rigged dials, switches, and zoom ring
  for (const ancestor of ancestorNames) {
    if (ancestor === 'ModeDialGroup') return 'mode-dial'
    if (ancestor === 'MainDialGroup') return 'main-dial'
    if (ancestor === 'SubDialGroup') return 'sub-dial'
    if (ancestor === 'PowerSwitchGroup') return 'power'
    if (ancestor === 'ZoomRingGroup') return 'zoom-ring'
  }

  const name = rawMeshName.trim()
  if (!name) return null

  // Normalize GLTFLoader sanitized names: underscores -> spaces, keep suffix info
  const normalized = name.replace(/_/g, ' ')
  // Strip either `.001` (Blender) or trailing `001` (GLTFLoader stripped dot)
  const base = normalized.replace(/\.?\d{3}$/, '')

  switch (base) {
    case 'Shutter':
      return 'shutter'
    case 'Power':
    case 'Lever':
      return 'power'
    case 'Record':
    case '●':
      return 'record'
    case 'ISO':
      return 'iso'
    case '±':
      return 'ev'
    case 'PC':
      return 'picture-control'
    case 'AUTO':
    case 'P':
    case 'S':
    case 'A':
    case 'M':
    case 'U1':
    case 'U2':
    case 'U3':
      return 'mode-dial'
    case 'DISP':
      return 'disp'
    case 'AF-ON':
      return 'af-on'
    case 'i':
      return 'i-menu'
    case 'MENU':
      return 'menu'
    case '>':
      return 'playback'
    case 'DEL':
      return 'delete'
    case 'CL':
      return 'release-mode'
    case '+':
      return 'zoom-in'
    case '–':
      return 'zoom-out'
    case 'OK':
      return 'ok'
    case 'LCD':
      return 'lcd'
    case 'Screen recess':
    case 'Recess floor':
    case 'Hinge':
      return 'screen-hinge'
    case 'Release':
    case 'Release rim':
      return 'lens-release'
    case 'EVF':
    case 'Ocular':
    case 'Diopter':
    case 'MonitorModeBtn':
      return 'evf'
    case 'PhotoVideoCollar':
    case 'PhotoVideoLever':
      return 'capture-selector'
    case 'SelectorPad':
    case 'SelectorRim':
      return 'dpad-ring'
    case 'Joystick':
      return 'sub-selector'
    case 'Texture':
      return 'sub-selector'
    default:
      break
  }

  // Front customizable Fn1 (upper -> Fn.001 / Fn001) and Fn2 (lower -> Fn)
  if (
    normalized === 'Fn.001' ||
    normalized === 'Fn001' ||
    normalized === 'Fn collar.001' ||
    normalized === 'Fn collar001'
  )
    return 'fn1'
  if (normalized === 'Fn' || normalized === 'Fn collar') return 'fn2'

  // Rear Sub-selector joystick & Multi-selector D-pad ring
  if (normalized === 'Object.001' || normalized === 'Object001')
    return 'sub-selector'
  if (normalized === 'Object') return 'dpad-ring'

  // Mode Dial, Command Dials & NIKKOR Zoom Ring
  if (normalized === 'Wheel' || normalized === 'Knurl') return 'mode-dial'
  if (
    normalized === 'Wheel.001' ||
    normalized === 'Wheel001' ||
    normalized === 'Knurl.001' ||
    normalized === 'Knurl001' ||
    normalized === 'MainDialCap' ||
    normalized === 'MainDialTick'
  )
    return 'main-dial'
  if (
    normalized === 'Wheel.002' ||
    normalized === 'Wheel002' ||
    normalized === 'Knurl.002' ||
    normalized === 'Knurl002'
  )
    return 'sub-dial'
  if (
    normalized.startsWith('Zoom ring') ||
    normalized === 'Zoom sleeve' ||
    normalized === 'Zoom scale' ||
    normalized === 'ZoomRingGroup'
  )
    return 'zoom-ring'

  // Rear D-pad directional arrows (both Blender `.001` and GLTFLoader `001`)
  if (normalized === '▲') return 'dpad-up'
  if (normalized === '▲.001' || normalized === '▲001') return 'dpad-left'
  if (normalized === '▲.002' || normalized === '▲002') return 'dpad-down'
  if (normalized === '▲.003' || normalized === '▲003') return 'dpad-right'

  return null
}

/**
 * Computes the combined Canvas 2D filter for live view & photo capture
 * based on active Nikon Picture Control, White Balance, and EV compensation.
 */
export function buildLiveViewFilter(
  pictureControl: PictureControlId,
  evStep: number,
  whiteBalance: WhiteBalanceId = 'AUTO1',
): string {
  const pc = getPictureControl(pictureControl)
  const wb = getWhiteBalance(whiteBalance)
  const brightness = Math.max(0.35, Math.min(1.85, 1 + evStep * 0.08))
  const parts: string[] = []
  if (pc.filter !== 'none') parts.push(pc.filter)
  if (wb.filter !== 'none') parts.push(wb.filter)
  if (evStep !== 0) parts.push(`brightness(${brightness.toFixed(2)})`)
  return parts.length > 0 ? parts.join(' ') : 'none'
}
