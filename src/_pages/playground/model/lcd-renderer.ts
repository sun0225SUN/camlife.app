import {
  APERTURES,
  buildLiveViewFilter,
  formatEv,
  getPictureControl,
  getWhiteBalance,
  ISO_VALUES,
  MENU_TABS,
  type MenuTabId,
  type NikonCameraState,
  SHUTTER_SPEEDS,
} from './camera-engine'

export const LCD_WIDTH = 960
export const LCD_HEIGHT = 640

const NIKON_YELLOW = '#e5c142'
const NIKON_BRIGHT_YELLOW = '#ffd100'
const NIKON_GREEN = '#34d399'
const NIKON_RED = '#ef4444'

import { thumbnailColumns, viewCenter } from './camera-controls'

// Reference Guide pp. 82–83. The setting label also identifies the OK action.
export function quickSettings(s: NikonCameraState) {
  const video = s.videoMode
  return [
    ['Set Picture Control', s.pictureControl],
    ['White balance', getWhiteBalance(s.whiteBalance).shortLabel],
    video
      ? ['Frame size/frame rate', `4K ${s.videoRate}`]
      : ['Image quality', s.quality],
    video
      ? ['Microphone sensitivity', `Mic ${s.mic}`]
      : ['Image size settings', `FX ${s.imageSize}`],
    ['AF-area mode', s.area],
    ['Focus mode', s.focusMode],
    video ? ['Electronic VR', '—'] : ['Tone mode', s.tone],
    ['Vibration reduction', s.vibrationReduction ? 'VR ON' : 'VR OFF'],
    ['Custom controls', 'Fn'],
    video ? ['Product review mode', '—'] : ['Metering', s.metering],
    ['Airplane mode', s.airplane ? 'ON' : 'OFF'],
    video ? ['Destination', 'SD 1'] : ['View memory card info', 'SD 1'],
  ] as const
}

interface MenuRowDef {
  label: string
  getValue: (s: NikonCameraState) => string
}

export function getMenuRowsForTab(tab: MenuTabId): readonly MenuRowDef[] {
  switch (tab) {
    case 'photo':
      return [
        { label: 'Storage folder', getValue: () => '100NCZ52' },
        { label: 'File naming', getValue: () => 'DSC' },
        { label: 'Image quality', getValue: (s) => `JPEG ${s.quality}` },
        { label: 'Image size settings', getValue: (s) => `FX ${s.imageSize}` },
        {
          label: 'Set Picture Control',
          getValue: (s) =>
            `${s.pictureControl} ${getPictureControl(s.pictureControl).label}`,
        },
        {
          label: 'White balance',
          getValue: (s) => getWhiteBalance(s.whiteBalance).shortLabel,
        },
        {
          label: 'ISO sensitivity settings',
          getValue: (s) => `ISO ${ISO_VALUES[s.isoIndex] ?? 400}`,
        },
        { label: 'Focus mode', getValue: (s) => s.focusMode },
      ]
    case 'video':
      return [
        { label: 'Video file type', getValue: () => 'H.265 10-bit' },
        {
          label: 'Frame size/frame rate',
          getValue: (s) => `4K ${s.videoRate}`,
        },
        { label: 'Video quality', getValue: () => 'HIGH' },
        {
          label: 'Set Picture Control',
          getValue: (s) => s.pictureControl,
        },
        {
          label: 'White balance',
          getValue: (s) => getWhiteBalance(s.whiteBalance).shortLabel,
        },
        { label: 'Electronic VR', getValue: () => 'ON' },
        { label: 'Microphone sensitivity', getValue: (s) => s.mic },
        { label: 'Wind noise reduction', getValue: () => 'OFF' },
      ]
    case 'custom':
      return [
        { label: 'a  Focus', getValue: (s) => s.focusMode },
        {
          label: 'b  Metering/exposure',
          getValue: (s) => `±${formatEv(s.evStep)}`,
        },
        {
          label: 'c  Timers/AE lock',
          getValue: (s) => (s.aeAfLocked ? 'ON' : 'OFF'),
        },
        {
          label: 'd  Shooting/display',
          getValue: (s) => s.displayMode.toUpperCase(),
        },
        { label: 'e  Bracketing/flash', getValue: () => 'AE' },
        { label: 'f  Controls', getValue: () => 'Fn1/Fn2' },
        { label: 'g  Video', getValue: () => 'NORMAL' },
        {
          label: 'd6 Silent mode',
          getValue: (s) => (s.silentShutter ? 'ON' : 'OFF'),
        },
      ]
    case 'playback':
      return [
        { label: 'Delete', getValue: (s) => `${s.photos.length} img` },
        { label: 'Playback folder', getValue: () => 'ALL' },
        {
          label: 'Playback display options',
          getValue: (s) => ['Basic', 'Exposure', 'None'][s.playbackInfo],
        },
        { label: 'Image review', getValue: () => 'ON' },
        { label: 'After delete', getValue: () => 'NEXT' },
        { label: 'Rotate tall', getValue: () => 'ON' },
        { label: 'Auto-rotate pictures', getValue: () => 'ON' },
        { label: 'Slide show', getValue: () => '' },
      ]
    case 'setup':
      return [
        { label: 'Format memory card', getValue: () => '' },
        { label: 'Save user settings', getValue: () => 'U1/U2/U3' },
        { label: 'Reset user settings', getValue: () => '' },
        { label: 'Language', getValue: () => 'EN / 中文' },
        { label: 'Time zone and date', getValue: () => 'UTC+8' },
        { label: 'Monitor brightness', getValue: () => '0' },
        {
          label: 'Silent mode',
          getValue: (s) => (s.silentShutter ? 'ON' : 'OFF'),
        },
        { label: 'Firmware version', getValue: () => 'C 1.00' },
      ]
    case 'network':
      return [
        {
          label: 'Airplane mode',
          getValue: (s) => (s.airplane ? 'ON' : 'OFF'),
        },
        { label: 'Connect to smart device', getValue: () => 'SnapBridge' },
        { label: 'Connect to PC', getValue: () => 'OFF' },
        { label: 'Nikon Imaging Cloud', getValue: () => 'READY' },
        { label: 'USB connection priority', getValue: () => 'UPLOAD' },
        { label: 'MAC address', getValue: () => 'Z5II' },
      ]
    case 'mymenu':
      return [
        {
          label: 'Set Picture Control',
          getValue: (s) =>
            `${s.pictureControl} ${getPictureControl(s.pictureControl).label}`,
        },
        { label: 'Release mode', getValue: (s) => s.releaseMode },
        {
          label: 'Silent mode',
          getValue: (s) => (s.silentShutter ? 'ON' : 'OFF'),
        },
        {
          label: 'Monitor display',
          getValue: (s) => s.displayMode.toUpperCase(),
        },
        { label: 'Focus mode', getValue: (s) => s.focusMode },
        {
          label: 'White balance',
          getValue: (s) => getWhiteBalance(s.whiteBalance).shortLabel,
        },
      ]
  }
}

const playbackImageCache = new Map<string, HTMLImageElement>()

function getCachedPlaybackImage(dataUrl: string): HTMLImageElement {
  const existing = playbackImageCache.get(dataUrl)
  if (existing) return existing
  const img = new Image()
  img.src = dataUrl
  playbackImageCache.set(dataUrl, img)
  return img
}

function drawCoverVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  w: number,
  h: number,
  focalLength = 24,
) {
  const vw = video.videoWidth || 1280
  const vh = video.videoHeight || 720
  const videoRatio = vw / vh
  const canvasRatio = w / h

  let sx = 0
  let sy = 0
  let sw = vw
  let sh = vh

  if (videoRatio > canvasRatio) {
    sw = vh * canvasRatio
    sx = (vw - sw) / 2
  } else {
    sh = vw / canvasRatio
    sy = (vh - sh) / 2
  }

  // Smooth optical zoom crop mapped from 24mm (1.0x) to 200mm (3.4x)
  const zoom = 1 + ((Math.max(24, Math.min(200, focalLength)) - 24) / 176) * 2.4
  const zoomedW = sw / zoom
  const zoomedH = sh / zoom
  const zoomedX = sx + (sw - zoomedW) / 2
  const zoomedY = sy + (sh - zoomedH) / 2

  ctx.drawImage(video, zoomedX, zoomedY, zoomedW, zoomedH, 0, 0, w, h)
}

function drawStandbyViewfinder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  webcamStatus: 'idle' | 'requesting' | 'active' | 'denied',
  now: number,
) {
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    30,
    w * 0.5,
    h * 0.5,
    w * 0.65,
  )
  grad.addColorStop(0, '#1e2430')
  grad.addColorStop(1, '#090b0f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 1
  for (let i = 1; i < 6; i++) {
    ctx.beginPath()
    ctx.moveTo((w / 6) * i, 0)
    ctx.lineTo((w / 6) * i, h)
    ctx.stroke()
  }
  for (let i = 1; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(0, (h / 4) * i)
    ctx.lineTo(w, (h / 4) * i)
    ctx.stroke()
  }

  const pulse = 0.72 + 0.28 * Math.sin(now / 500)
  ctx.fillStyle = `rgba(255,255,255,${pulse.toFixed(2)})`
  ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const text =
    webcamStatus === 'requesting'
      ? 'ACTIVATING SENSOR...'
      : webcamStatus === 'denied'
        ? 'NO CAMERA SIGNAL · VIRTUAL SHUTTER READY'
        : 'ACTIVATE WEBCAM FOR LIVE VIEW'
  ctx.fillText(text, w / 2, h / 2 - 14)

  ctx.fillStyle = 'rgba(255,209,0,0.9)'
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('NIKON Z5II  ·  FX 24.5MP', w / 2, h / 2 + 26)
}

/** Draws authentic crisp Nikon menu tab icons on the left vertical rail (matching Z5II RG p.74) */
function drawMenuTabIcon(
  ctx: CanvasRenderingContext2D,
  tabId: MenuTabId,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  switch (tabId) {
    case 'photo': {
      // Camera body + lens circle
      ctx.fillRect(cx - 17, cy - 9, 34, 22)
      ctx.fillRect(cx - 8, cy - 14, 16, 6)
      ctx.fillStyle = '#24262b'
      ctx.beginPath()
      ctx.arc(cx, cy + 2, 7.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 2.4
      ctx.stroke()
      break
    }
    case 'video': {
      // Cine camera body + lens cone
      ctx.fillRect(cx - 16, cy - 9, 24, 18)
      ctx.beginPath()
      ctx.moveTo(cx + 8, cy - 3)
      ctx.lineTo(cx + 18, cy - 9)
      ctx.lineTo(cx + 18, cy + 9)
      ctx.lineTo(cx + 8, cy + 3)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'custom': {
      // Pencil diagonal
      ctx.beginPath()
      ctx.moveTo(cx - 12, cy + 12)
      ctx.lineTo(cx + 8, cy - 12)
      ctx.lineTo(cx + 14, cy - 6)
      ctx.lineTo(cx - 6, cy + 14)
      ctx.lineTo(cx - 14, cy + 14)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'playback': {
      // Rounded frame + play triangle
      ctx.strokeRect(cx - 16, cy - 11, 32, 22)
      ctx.beginPath()
      ctx.moveTo(cx - 5, cy - 6)
      ctx.lineTo(cx + 8, cy)
      ctx.lineTo(cx - 5, cy + 6)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'setup': {
      // Wrench
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.moveTo(cx, cy - 2)
      ctx.lineTo(cx, cy + 13)
      ctx.stroke()
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy - 7, 7, 0.25 * Math.PI, 2.75 * Math.PI)
      ctx.stroke()
      break
    }
    case 'network': {
      // Globe
      ctx.beginPath()
      ctx.arc(cx, cy, 13, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(cx, cy, 6, 13, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - 13, cy)
      ctx.lineTo(cx + 13, cy)
      ctx.stroke()
      break
    }
    case 'mymenu': {
      // List bars + star/check
      for (const dy of [-9, 0, 9]) {
        ctx.fillRect(cx - 14, cy + dy - 1.5, 28, 3)
      }
      break
    }
  }
  ctx.restore()
}

export function renderNikonLcd(
  ctx: CanvasRenderingContext2D,
  state: NikonCameraState,
  video: HTMLVideoElement | null,
  webcamStatus: 'idle' | 'requesting' | 'active' | 'denied',
  now: number,
) {
  const w = LCD_WIDTH
  const h = LCD_HEIGHT

  ctx.save()
  ctx.filter = 'none'

  // 1. Powered OFF -> matte black glass
  if (!state.poweredOn) {
    ctx.fillStyle = '#07080a'
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
    return
  }

  // 2. Nikon Z5II boot splash
  if (now < state.bootingUntil) {
    ctx.fillStyle = '#050608'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = NIKON_BRIGHT_YELLOW
    ctx.font = 'italic 800 68px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Nikon', w / 2, h / 2 - 22)
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.fillText('Z 5 II', w / 2, h / 2 + 38)
    ctx.restore()
    return
  }

  // 3. Playback Mode
  if (state.screenMode === 'playback') {
    ctx.fillStyle = '#050608'
    ctx.fillRect(0, 0, w, h)

    const photo = state.photos[state.playbackIndex]
    if (!photo) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)'
      ctx.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('Folder contains no images.', w / 2, h / 2)
      ctx.restore()
      return
    }

    if (state.thumbnails > 1 && !state.pendingDelete) {
      const count = state.thumbnails
      const cols = thumbnailColumns(count)
      const start = Math.floor(state.playbackIndex / count) * count
      const cw = w / cols,
        ch = (h * cols) / count
      state.photos.slice(start, start + count).forEach((item, i) => {
        const x = (i % cols) * cw,
          y = Math.floor(i / cols) * ch
        const im = getCachedPlaybackImage(item.dataUrl)
        const width = Math.min(cw, ch * 1.5) - 8
        if (im.naturalWidth)
          ctx.drawImage(
            im,
            x + (cw - width) / 2,
            y + (ch - width / 1.5) / 2,
            width,
            width / 1.5,
          )
        if (start + i === state.playbackIndex) {
          ctx.strokeStyle = NIKON_BRIGHT_YELLOW
          ctx.lineWidth = 4
          ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6)
        }
        if (item.protected) {
          ctx.fillStyle = NIKON_YELLOW
          ctx.font = 'bold 20px sans-serif'
          ctx.fillText('P', x + 12, y + 24)
        }
      })
      ctx.restore()
      return
    }
    const img = getCachedPlaybackImage(photo.dataUrl)
    if (img.complete && img.naturalWidth > 0) {
      const zoom = state.playbackZoom
      const drawW = w * zoom
      const drawH = h * zoom
      const cx = viewCenter(state.playbackCenter.x, zoom),
        cy = viewCenter(state.playbackCenter.y, zoom)
      ctx.drawImage(img, w / 2 - cx * drawW, h / 2 - cy * drawH, drawW, drawH)
      if (zoom > 1) {
        ctx.drawImage(img, w - 196, h - 190, 180, 120)
        ctx.strokeStyle = NIKON_YELLOW
        ctx.lineWidth = 3
        ctx.strokeRect(
          w - 196 + (cx - 0.5 / zoom) * 180,
          h - 190 + (cy - 0.5 / zoom) * 120,
          180 / zoom,
          120 / zoom,
        )
      }
    }

    if (state.playbackInfo !== 2 || state.playbackZoom > 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.62)'
      ctx.fillRect(0, 0, w, 54)
      ctx.fillStyle = '#ffffff'
      ctx.font = '600 22px ui-monospace, SFMono-Regular, monospace'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(
        `${photo.protected ? '[P]' : '▶'}  ${photo.filename}`,
        24,
        28,
      )

      ctx.textAlign = 'right'
      ctx.fillStyle = NIKON_BRIGHT_YELLOW
      ctx.fillText(
        `${state.playbackIndex + 1} / ${state.photos.length}${state.playbackZoom > 1 ? `  ${state.playbackZoom}x` : ''}`,
        w - 24,
        28,
      )

      ctx.fillStyle = 'rgba(0,0,0,0.68)'
      ctx.fillRect(0, h - 56, w, 56)
      ctx.fillStyle = '#e5e7eb'
      ctx.font = '500 22px ui-monospace, SFMono-Regular, monospace'
      ctx.textAlign = 'left'
      ctx.fillText(
        `${photo.mode}   ${photo.shutter}   F${photo.aperture.toFixed(1)}   ISO ${photo.iso}   EV ${formatEv(photo.ev)}   [${photo.pictureControl}]`,
        24,
        h - 27,
      )

      if (state.playbackInfo === 1) {
        ctx.fillStyle = 'rgba(0,0,0,.7)'
        ctx.fillRect(18, 78, 420, 90)
        ctx.fillStyle = '#fff'
        ctx.fillText(new Date(photo.capturedAt).toLocaleString(), 34, 108)
        ctx.fillText(
          `WB ${photo.whiteBalance}    ${photo.pictureControl}`,
          34,
          144,
        )
      }
    }
    if (state.pendingDelete) {
      ctx.fillStyle = 'rgba(10, 12, 16, 0.9)'
      ctx.fillRect(w / 2 - 230, h / 2 - 64, 460, 128)
      ctx.strokeStyle = NIKON_YELLOW
      ctx.lineWidth = 3
      ctx.strokeRect(w / 2 - 230, h / 2 - 64, 460, 128)
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('Delete this image?', w / 2, h / 2 - 18)
      ctx.fillStyle = NIKON_YELLOW
      ctx.font = '600 20px ui-monospace, SFMono-Regular, monospace'
      ctx.fillText('Press DEL again to confirm', w / 2, h / 2 + 26)
    }

    ctx.restore()
    return
  }

  // 4. Official Nikon Z5II 7-Tab Menu UI (matching Reference Guide p.74)
  if (state.screenMode === 'menu') {
    const railW = 92
    const headerH = 58
    const activeTab = MENU_TABS[state.menuTabIndex] ?? MENU_TABS[0]
    const rows = getMenuRowsForTab(activeTab.id)

    // Main charcoal canvas
    ctx.fillStyle = '#25272b'
    ctx.fillRect(0, 0, w, h)

    // Left 7-tab dark rail
    ctx.fillStyle = '#1b1d20'
    ctx.fillRect(0, 0, railW, h)
    ctx.fillStyle = '#3b3e45'
    ctx.fillRect(railW - 1, 0, 1, h)

    const tabH = (h - 12) / MENU_TABS.length
    MENU_TABS.forEach((tab, idx) => {
      const ty = 6 + idx * tabH
      const active = idx === state.menuTabIndex
      if (active) {
        // Authentic Nikon active tab highlight block
        ctx.fillStyle = '#3c3f46'
        ctx.fillRect(6, ty + 4, railW - 7, tabH - 8)
        ctx.fillStyle = NIKON_YELLOW
        ctx.fillRect(0, ty + 4, 6, tabH - 8)
      }
      drawMenuTabIcon(
        ctx,
        tab.id,
        railW / 2 + 2,
        ty + tabH / 2,
        active ? '#ffffff' : '#8b909a',
      )
    })

    // Top menu header bar
    ctx.fillStyle = '#1d1f23'
    ctx.fillRect(railW, 0, w - railW, headerH)
    ctx.fillStyle = '#3a3d44'
    ctx.fillRect(railW, headerH - 1, w - railW, 1)

    ctx.fillStyle = '#f3f4f6'
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(activeTab.title, railW + (w - railW) / 2, headerH / 2 + 1)

    // Top-right (?) help badge
    ctx.fillStyle = '#525660'
    ctx.beginPath()
    ctx.arc(w - 34, headerH / 2, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.fillText('?', w - 34, headerH / 2 + 1)

    // Menu rows (solid Nikon gold highlight bar on active row, value + chevron on right)
    const listTop = headerH + 8
    const rowH = 68
    const scrollBarX = w - 16

    rows.forEach((row, index) => {
      const y = listTop + index * rowH
      const active = index === state.menuIndex % rows.length

      if (active) {
        ctx.fillStyle = NIKON_YELLOW
        ctx.fillRect(railW + 8, y + 3, w - railW - 32, rowH - 6)
      } else {
        ctx.fillStyle = '#33363d'
        ctx.fillRect(railW + 18, y + rowH - 1, w - railW - 44, 1)
      }

      ctx.fillStyle = active ? '#111214' : '#e5e7eb'
      ctx.font = active
        ? '700 24px -apple-system, BlinkMacSystemFont, sans-serif'
        : '500 24px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(row.label, railW + 26, y + rowH / 2)

      const val = row.getValue(state)
      if (val) {
        ctx.fillStyle = active ? '#1f2937' : '#d1d5db'
        ctx.font = '600 21px ui-monospace, SFMono-Regular, monospace'
        ctx.textAlign = 'right'
        ctx.fillText(val, w - 58, y + rowH / 2)
      }

      // Right chevron '>'
      ctx.fillStyle = active ? '#111214' : '#8b909a'
      ctx.font = '700 22px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('›', w - 36, y + rowH / 2)
    })

    // Right scrollbar track + thumb
    ctx.fillStyle = '#181a1d'
    ctx.fillRect(scrollBarX, listTop + 4, 6, h - listTop - 16)
    const thumbH = Math.max(44, (h - listTop - 24) / Math.max(1, rows.length))
    const thumbY =
      listTop +
      4 +
      ((state.menuIndex % rows.length) / Math.max(1, rows.length - 1)) *
        (h - listTop - 24 - thumbH)
    ctx.fillStyle = '#8b909a'
    ctx.fillRect(scrollBarX, thumbY, 6, thumbH)

    ctx.restore()
    return
  }

  // 5. Live View (and i-Menu overlay)
  if (now < state.shutterFlashUntil) {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
    return
  }

  const hasVideo =
    webcamStatus === 'active' &&
    video &&
    video.readyState >= 2 &&
    video.videoWidth > 0

  ctx.save()
  const zoom = state.liveZoom
  const cx = viewCenter(state.focusPoint.x, zoom),
    cy = viewCenter(state.focusPoint.y, zoom)
  ctx.translate(w * (0.5 - cx * zoom), h * (0.5 - cy * zoom))
  ctx.scale(zoom, zoom)
  if (hasVideo) {
    ctx.save()
    ctx.filter = buildLiveViewFilter(
      state.pictureControl,
      state.evStep,
      state.whiteBalance,
    )
    drawCoverVideo(ctx, video, w, h, state.focalLength)
    ctx.restore()
  } else {
    drawStandbyViewfinder(ctx, w, h, webcamStatus, now)
  }

  ctx.restore()
  if (zoom > 1) {
    ctx.fillStyle = 'rgba(0,0,0,.68)'
    ctx.fillRect(w - 180, h - 186, 156, 104)
    ctx.strokeStyle = NIKON_YELLOW
    ctx.lineWidth = 3
    ctx.strokeRect(
      w - 180 + (cx - 0.5 / zoom) * 156,
      h - 186 + (cy - 0.5 / zoom) * 104,
      156 / zoom,
      104 / zoom,
    )
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 20px monospace'
    ctx.fillText(`${zoom}×`, w - 177, h - 193)
  }
  if (state.lensReleased) {
    ctx.fillStyle = '#09090b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.font = '600 26px sans-serif'
    ctx.fillText('Lens not attached', w / 2, h / 2)
    if (state.screenMode === 'live') {
      ctx.restore()
      return
    }
  }
  // Self-timer countdown overlay
  if (state.selfTimerSeconds !== null) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = NIKON_BRIGHT_YELLOW
    ctx.font = '800 84px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(state.selfTimerSeconds), w / 2, h / 2 + 4)
  }

  if (state.displayMode === 'grid') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 1.5
    for (const frac of [1 / 3, 2 / 3]) {
      ctx.beginPath()
      ctx.moveTo(w * frac, 54)
      ctx.lineTo(w * frac, h - 68)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(0, h * frac)
      ctx.lineTo(w, h * frac)
      ctx.stroke()
    }
  }

  if (state.displayMode === 'level') {
    ctx.strokeStyle = NIKON_GREEN
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(w * 0.28, h * 0.5)
    ctx.lineTo(w * 0.42, h * 0.5)
    ctx.moveTo(w * 0.58, h * 0.5)
    ctx.lineTo(w * 0.72, h * 0.5)
    ctx.stroke()
  }

  if (state.screenMode === 'live') {
    const fx = (0.5 + (state.focusPoint.x - cx) * zoom) * w
    const fy = (0.5 + (state.focusPoint.y - cy) * zoom) * h
    const boxW = state.area === 'Wide' ? 180 : 86
    const boxH = state.area === 'Wide' ? 120 : 64
    const afLocked = state.aeAfLocked || now < state.afLockedUntil
    ctx.strokeStyle = afLocked ? NIKON_GREEN : 'rgba(255, 70, 70, 0.92)'
    ctx.lineWidth = afLocked ? 4 : 3
    const corner = 16
    const x0 = fx - boxW / 2
    const y0 = fy - boxH / 2
    const x1 = fx + boxW / 2
    const y1 = fy + boxH / 2

    ctx.beginPath()
    ctx.moveTo(x0, y0 + corner)
    ctx.lineTo(x0, y0)
    ctx.lineTo(x0 + corner, y0)
    ctx.moveTo(x1 - corner, y0)
    ctx.lineTo(x1, y0)
    ctx.lineTo(x1, y0 + corner)
    ctx.moveTo(x1, y1 - corner)
    ctx.lineTo(x1, y1)
    ctx.lineTo(x1 - corner, y1)
    ctx.moveTo(x0 + corner, y1)
    ctx.lineTo(x0, y1)
    ctx.lineTo(x0, y1 - corner)
    ctx.stroke()
  }

  if (state.isRecording && state.recordStartedAt) {
    const secs = Math.floor((now - state.recordStartedAt) / 1000)
    const mm = String(Math.floor(secs / 60)).padStart(2, '0')
    const ss = String(secs % 60).padStart(2, '0')
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(w / 2 - 96, 68, 192, 42)
    ctx.fillStyle = Math.floor(now / 500) % 2 === 0 ? NIKON_RED : '#7f1d1d'
    ctx.beginPath()
    ctx.arc(w / 2 - 66, 89, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`REC ${mm}:${ss}`, w / 2 - 46, 90)
  }

  if (state.displayMode !== 'clean' && state.screenMode === 'live') {
    ctx.fillStyle = 'rgba(0,0,0,0.48)'
    ctx.fillRect(0, 0, w, 52)

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(18, 10, 44, 32)
    ctx.fillStyle = '#09090b'
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(state.mode, 40, 27)

    const wb = getWhiteBalance(state.whiteBalance)
    const focal = state.focalLength
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 20px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'left'
    ctx.fillText(
      `${state.videoMode ? `VIDEO ${state.videoRate}` : state.releaseMode}   ${state.focusMode}   ${state.pictureControl}   WB ${wb.shortLabel}   ${focal}mm`,
      78,
      27,
    )

    if (state.aeAfLocked) {
      ctx.fillStyle = NIKON_BRIGHT_YELLOW
      ctx.fillRect(w - 244, 11, 64, 30)
      ctx.fillStyle = '#09090b'
      ctx.font = '800 18px ui-monospace, SFMono-Regular, monospace'
      ctx.textAlign = 'center'
      ctx.fillText('AE-L', w - 212, 27)
    }

    ctx.textAlign = 'right'
    ctx.fillStyle = '#e5e7eb'
    ctx.fillText(`[ ${Math.max(1, 999 - state.photos.length)} ]`, w - 78, 27)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(w - 58, 16, 36, 20)
    ctx.fillStyle = NIKON_GREEN
    ctx.fillRect(w - 54, 20, 26, 12)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(w - 22, 21, 4, 10)

    ctx.fillStyle = 'rgba(0,0,0,0.62)'
    ctx.fillRect(0, h - 66, w, 66)

    const shutter = SHUTTER_SPEEDS[state.shutterIndex] ?? '1/250'
    const aperture = APERTURES[state.apertureIndex] ?? 4.0
    const iso = ISO_VALUES[state.isoIndex] ?? 400

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(shutter, 28, h - 32)
    ctx.fillText(`F${aperture.toFixed(1)}`, 188, h - 32)

    const meterX = 365
    const meterY = h - 32
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    for (let step = -9; step <= 9; step++) {
      const x = meterX + (step + 9) * 11
      const tall = step % 3 === 0
      ctx.fillRect(x, meterY - (tall ? 10 : 5), 2, tall ? 20 : 10)
    }
    ctx.fillStyle = NIKON_BRIGHT_YELLOW
    ctx.fillRect(meterX + (state.evStep + 9) * 11 - 2, meterY - 14, 6, 28)

    ctx.fillStyle = state.evStep === 0 ? '#d1d5db' : NIKON_BRIGHT_YELLOW
    ctx.font = '600 22px ui-monospace, SFMono-Regular, monospace'
    ctx.fillText(`±${formatEv(state.evStep)}`, 590, h - 32)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 26px ui-monospace, SFMono-Regular, monospace'
    ctx.fillText(`ISO ${iso}`, w - 28, h - 32)
  }

  // 6. Authentic Nikon Z5II 2×6 i-Menu overlay (matching Reference Guide p.80)
  if (state.screenMode === 'imenu') {
    const items = quickSettings(state)
    const activeItem = items[state.iMenuIndex]
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(w / 2 - 180, h - 296, 360, 42)
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(activeItem[0], w / 2, h - 275)

    // 2x6 dark translucent grid
    const barY = h - 244
    const barH = 192
    ctx.fillStyle = 'rgba(18, 20, 24, 0.92)'
    ctx.fillRect(16, barY, w - 32, barH)

    const cols = 6
    const cellW = (w - 32) / cols
    const cellH = barH / 2

    items.forEach((item, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const x = 16 + col * cellW
      const y = barY + row * cellH
      const active = idx === state.iMenuIndex % items.length

      ctx.fillStyle = active ? NIKON_YELLOW : 'rgba(255,255,255,0.03)'
      ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4)
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'
      ctx.lineWidth = 1.5
      ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4)

      ctx.fillStyle = active ? '#111214' : '#f3f4f6'
      ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(item[1], x + cellW / 2, y + cellH / 2)
    })

    // Bottom-right legend bar (i: Return, OK Set)
    ctx.fillStyle = 'rgba(18, 20, 24, 0.92)'
    ctx.fillRect(w - 220, h - 46, 204, 34)
    ctx.fillStyle = '#d1d5db'
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'right'
    ctx.fillText('i:↩   OK Set', w - 26, h - 29)
  }

  ctx.restore()
}
