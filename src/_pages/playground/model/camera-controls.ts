import {
  APERTURES,
  type CameraControlId,
  DISPLAY_MODES,
  FOCUS_MODES,
  ISO_VALUES,
  PICTURE_CONTROLS,
  RELEASE_MODES,
  SHUTTER_SPEEDS,
  type NikonCameraState as State,
  WHITE_BALANCES,
} from './camera-engine'

function cycle<T>(list: readonly T[], current: T): T {
  return list[(list.indexOf(current) + 1) % list.length]
}
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))

export function turnExposureDial(
  s: State,
  main: boolean,
  delta: number,
): State {
  const manual = s.mode === 'M' || s.mode.startsWith('U')
  const next = {
    ...s,
    mainDialStep: s.mainDialStep + (main ? delta : 0),
    subDialStep: s.subDialStep + (main ? 0 : delta),
  }
  if (main && (manual || s.mode === 'S' || s.mode === 'P')) {
    next.shutterIndex = clamp(s.shutterIndex + delta, SHUTTER_SPEEDS.length - 1)
    if (!manual)
      next.apertureIndex = clamp(
        s.apertureIndex + 3 * (next.shutterIndex - s.shutterIndex),
        APERTURES.length - 1,
      )
  } else if (!main && (manual || s.mode === 'A')) {
    next.apertureIndex = clamp(s.apertureIndex + delta, APERTURES.length - 1)
    if (!manual)
      next.shutterIndex = clamp(
        s.shutterIndex +
          Math.round(next.apertureIndex / 3) -
          Math.round(s.apertureIndex / 3),
        SHUTTER_SPEEDS.length - 1,
      )
  }
  return next
}

export function changeSetting(s: State, label: string): State {
  switch (label) {
    case 'Set Picture Control':
      return {
        ...s,
        pictureControl: cycle(
          PICTURE_CONTROLS.map((p) => p.id),
          s.pictureControl,
        ),
      }
    case 'White balance':
      return {
        ...s,
        whiteBalance: cycle(
          WHITE_BALANCES.map((w) => w.id),
          s.whiteBalance,
        ),
      }
    case 'Image quality':
      return {
        ...s,
        quality: cycle(['FINE', 'NORMAL', 'BASIC'] as const, s.quality),
      }
    case 'Image size settings':
      return { ...s, imageSize: cycle(['L', 'M', 'S'] as const, s.imageSize) }
    case 'AF-area mode':
      return { ...s, area: cycle(['Single', 'Wide', 'Auto'] as const, s.area) }
    case 'a  Focus':
    case 'Focus mode':
      return {
        ...s,
        focusMode: cycle(FOCUS_MODES, s.focusMode),
        afLockedUntil: 0,
      }
    case 'Tone mode':
      return { ...s, tone: s.tone === 'SDR' ? 'HLG' : 'SDR' }
    case 'Vibration reduction':
      return { ...s, vibrationReduction: !s.vibrationReduction }
    case 'Custom controls':
      return { ...s, screenMode: 'menu', menuTabIndex: 2, menuIndex: 5 }
    case 'Metering':
      return {
        ...s,
        metering: cycle(['Matrix', 'Center', 'Spot'] as const, s.metering),
      }
    case 'Airplane mode':
      return { ...s, airplane: !s.airplane }
    case 'Frame size/frame rate':
      return { ...s, videoRate: s.videoRate === '30p' ? '60p' : '30p' }
    case 'Microphone sensitivity':
      return { ...s, mic: s.mic === 'Auto' ? 'Off' : 'Auto' }
    case 'Release mode':
      return { ...s, releaseMode: cycle(RELEASE_MODES, s.releaseMode) }
    case 'ISO sensitivity settings':
      return { ...s, isoIndex: (s.isoIndex + 1) % ISO_VALUES.length }
    case 'd6 Silent mode':
    case 'Silent mode':
      return { ...s, silentShutter: !s.silentShutter }
    case 'd  Shooting/display':
    case 'Monitor display':
      return { ...s, displayMode: cycle(DISPLAY_MODES, s.displayMode) }
    case 'Playback display options':
      return { ...s, playbackInfo: (s.playbackInfo + 1) % 3 }
    case 'Delete':
      return s.photos.length && !s.photos[s.playbackIndex]?.protected
        ? { ...s, screenMode: 'playback', thumbnails: 1, pendingDelete: true }
        : s
    default:
      return s
  }
}

export function thumbnailColumns(count: number) {
  return count === 72 ? 9 : Math.sqrt(count)
}
export function viewCenter(point: number, zoom: number) {
  const edge = 0.5 / zoom
  return Math.max(edge, Math.min(1 - edge, point))
}

export function playbackControl(s: State, key: CameraControlId): State {
  const photo = s.photos[s.playbackIndex]
  if (!photo) return s
  const next = { ...s, pendingDelete: false }
  if (key === 'release-mode') {
    next.photos = s.photos.map((p) =>
      p === photo ? { ...p, protected: !p.protected } : p,
    )
  } else if (
    key === 'disp' ||
    (s.thumbnails === 1 &&
      s.playbackZoom === 1 &&
      (key === 'dpad-up' || key === 'dpad-down'))
  ) {
    next.playbackInfo = (s.playbackInfo + (key === 'dpad-up' ? 2 : 1)) % 3
  } else if (key === 'ok') {
    next.thumbnails = 1
    next.playbackZoom = s.thumbnails === 1 && s.playbackZoom === 1 ? 2 : 1
  } else if (key === 'zoom-out' && s.playbackZoom === 1) {
    next.thumbnails = s.thumbnails === 1 ? 4 : s.thumbnails === 4 ? 9 : 72
  } else if (key === 'zoom-in' && s.thumbnails > 1) {
    next.thumbnails = s.thumbnails === 72 ? 9 : s.thumbnails === 9 ? 4 : 1
  } else if (key === 'zoom-in' || key === 'zoom-out') {
    next.playbackZoom = Math.max(
      1,
      Math.min(32, s.playbackZoom * (key === 'zoom-in' ? 2 : 0.5)),
    )
  } else if (key.startsWith('dpad-')) {
    const x = key === 'dpad-left' ? -1 : key === 'dpad-right' ? 1 : 0
    const y = key === 'dpad-up' ? -1 : key === 'dpad-down' ? 1 : 0
    if (s.playbackZoom > 1) {
      next.playbackCenter = {
        x: viewCenter(
          s.playbackCenter.x + (x * 0.25) / s.playbackZoom,
          s.playbackZoom,
        ),
        y: viewCenter(
          s.playbackCenter.y + (y * 0.25) / s.playbackZoom,
          s.playbackZoom,
        ),
      }
    } else {
      const delta =
        s.thumbnails === 1 ? -x : x + y * thumbnailColumns(s.thumbnails)
      next.playbackIndex =
        (s.playbackIndex + (delta % s.photos.length) + s.photos.length) %
        s.photos.length
    }
  }
  if (next.playbackZoom === 1) next.playbackCenter = { x: 0.5, y: 0.5 }
  return next
}

// Rotate the lens index from twelve o'clock to the body's (25, 24) mark
// before allowing axial travel. Running the same path backwards seats it first.
export function lensPose(progress: number) {
  const smooth = (value: number) => {
    const t = clamp(value, 1)
    return t * t * (3 - 2 * t)
  }
  return {
    angle: -Math.atan2(25, 24) * smooth(progress / 0.46),
    extension: 16 * smooth((progress - 0.46) / 0.54),
  }
}
