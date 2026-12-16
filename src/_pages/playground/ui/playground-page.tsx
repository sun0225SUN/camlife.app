'use client'

import {
  Box,
  Camera,
  Download,
  Grid3x3,
  Layers,
  Pause,
  Play,
  Power,
  RotateCcw,
  VideoOff,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useCallback, useEffect, useRef, useState } from 'react'
import { env } from '@/env'
import { ThemeToggle } from '@/features/theme'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Button, buttonVariants } from '@/shared/ui/button'
import { Separator } from '@/shared/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/ui/tooltip'
import { nikonAudio } from '../model/camera-audio'
import {
  changeSetting,
  playbackControl,
  thumbnailColumns,
  turnExposureDial,
} from '../model/camera-controls'
import {
  APERTURES,
  buildLiveViewFilter,
  type CameraControlId,
  type CapturedPhoto,
  createInitialCameraState,
  DISPLAY_MODES,
  FOCUS_MODES,
  formatEv,
  getPictureControl,
  ISO_VALUES,
  MENU_TABS,
  type NikonCameraState,
  PICTURE_CONTROLS,
  RELEASE_MODES,
  SHOOTING_MODES,
  SHUTTER_SPEEDS,
  WHITE_BALANCES,
} from '../model/camera-engine'
import {
  CAMERA_PRESETS,
  type CameraPresetId,
  type StudioTheme,
} from '../model/camera-presets'
import { getMenuRowsForTab, quickSettings } from '../model/lcd-renderer'
import { NikonViewer, type NikonViewerHandle } from './nikon-viewer'

const MODEL_URL =
  env.NEXT_PUBLIC_CAMERA_MODEL_URL ?? '/models/nikon-z5ii.glb?v=26'

const hudSurface =
  'border border-border/80 bg-background/80 text-foreground shadow-sm backdrop-blur-xl'

export function PlaygroundPage() {
  const t = useTranslations('playground')
  const tTheme = useTranslations('theme')
  const { resolvedTheme } = useTheme()
  const studioTheme: StudioTheme = resolvedTheme === 'dark' ? 'dark' : 'light'

  const viewerRef = useRef<NikonViewerHandle>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const shotTimers = useRef<number[]>([])
  const cancelShots = useCallback(() => {
    for (const id of shotTimers.current) window.clearTimeout(id)
    shotTimers.current = []
  }, [])
  useEffect(() => cancelShots, [cancelShots])
  const actionTimerRef = useRef<number | null>(null)

  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero')
  const [autoRotate, setAutoRotate] = useState(false)
  const [wireframe, setWireframe] = useState(false)
  const [showGrid, setShowGrid] = useState(true)

  const [loadProgress, setLoadProgress] = useState(0)
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [webcamStatus, setWebcamStatus] = useState<
    'idle' | 'requesting' | 'active' | 'denied'
  >('idle')
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  )

  const [cameraState, setCameraState] = useState<NikonCameraState>(() =>
    createInitialCameraState(),
  )
  const [attaching, setAttaching] = useState(false)
  const cameraStateRef = useRef(cameraState)
  cameraStateRef.current = cameraState

  const showActionFeedback = useCallback((label: string) => {
    setCameraState((prev) => ({ ...prev, lastActionLabel: label }))
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current)
    actionTimerRef.current = window.setTimeout(() => {
      setCameraState((prev) => ({ ...prev, lastActionLabel: null }))
    }, 1800)
  }, [])

  const activateWebcam = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setWebcamStatus('denied')
      return
    }
    setWebcamStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 854 },
        },
        audio: false,
      })
      streamRef.current?.getTracks().forEach((track) => {
        track.stop()
      })
      streamRef.current = stream
      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      await video.play()
      videoRef.current = video
      setVideoElement(video)
      setWebcamStatus('active')
    } catch {
      setWebcamStatus('denied')
    }
  }, [])

  // Boot splash + request webcam activation immediately on entering the playground
  useEffect(() => {
    setCameraState((prev) => ({ ...prev, bootingUntil: Date.now() + 650 }))
    void activateWebcam()
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current)
      streamRef.current?.getTracks().forEach((track) => {
        track.stop()
      })
      streamRef.current = null
    }
  }, [activateWebcam])

  const captureCameraPhoto = useCallback(
    (state: NikonCameraState): CapturedPhoto => {
      const canvas = document.createElement('canvas')
      canvas.width = { L: 1200, M: 900, S: 600 }[state.imageSize]
      canvas.height = (canvas.width * 2) / 3
      const ctx = canvas.getContext('2d')
      const video = videoRef.current
      if (ctx) {
        if (video && video.readyState >= 2 && video.videoWidth > 0) {
          const vw = video.videoWidth
          const vh = video.videoHeight
          const videoRatio = vw / vh
          const targetRatio = canvas.width / canvas.height
          let sx = 0
          let sy = 0
          let sw = vw
          let sh = vh
          if (videoRatio > targetRatio) {
            sw = vh * targetRatio
            sx = (vw - sw) / 2
          } else {
            sh = vw / targetRatio
            sy = (vh - sh) / 2
          }
          const effectiveFocal = state.focalLength
          const zoom = 1 + ((effectiveFocal - 24) / 176) * 2.4
          const zoomedW = sw / zoom
          const zoomedH = sh / zoom
          const zoomedX = sx + (sw - zoomedW) / 2
          const zoomedY = sy + (sh - zoomedH) / 2
          ctx.filter = buildLiveViewFilter(
            state.pictureControl,
            state.evStep,
            state.whiteBalance,
          )
          ctx.drawImage(
            video,
            zoomedX,
            zoomedY,
            zoomedW,
            zoomedH,
            0,
            0,
            canvas.width,
            canvas.height,
          )
        } else {
          // Styled optical fallback capture when webcam is unavailable
          const grad = ctx.createLinearGradient(
            0,
            0,
            canvas.width,
            canvas.height,
          )
          grad.addColorStop(0, '#1e293b')
          grad.addColorStop(1, '#0f172a')
          ctx.fillStyle = grad
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = '#ffd100'
          ctx.font = '700 44px -apple-system, BlinkMacSystemFont, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText('NIKON Z5II', canvas.width / 2, canvas.height / 2 - 16)
          ctx.fillStyle = 'rgba(255,255,255,0.7)'
          ctx.font = '500 24px ui-monospace, SFMono-Regular, monospace'
          ctx.fillText(
            `${state.mode}  ${SHUTTER_SPEEDS[state.shutterIndex]}  F${(APERTURES[state.apertureIndex] ?? 4).toFixed(1)}  ISO ${ISO_VALUES[state.isoIndex]}`,
            canvas.width / 2,
            canvas.height / 2 + 34,
          )
        }
      }

      const nextNum = String(state.photos.length + 1).padStart(4, '0')
      return {
        id: `photo-${Date.now()}`,
        filename: `DSC_${nextNum}.JPG`,
        dataUrl: canvas.toDataURL(
          'image/jpeg',
          { FINE: 0.95, NORMAL: 0.8, BASIC: 0.55 }[state.quality],
        ),
        capturedAt: Date.now(),
        mode: state.mode,
        shutter: SHUTTER_SPEEDS[state.shutterIndex] ?? '1/250',
        aperture: APERTURES[state.apertureIndex] ?? 4.0,
        iso: ISO_VALUES[state.isoIndex] ?? 400,
        ev: state.evStep,
        pictureControl: state.pictureControl,
        whiteBalance: state.whiteBalance,
      }
    },
    [],
  )

  const handleControlPress = useCallback(
    (control: CameraControlId, lcdUv?: { x: number; y: number }) => {
      const current = cameraStateRef.current
      const now = Date.now()

      if (control === 'lens-release') {
        if (current.lensReleased) {
          setAttaching(true)
          return
        }
        cancelShots()
        nikonAudio.playButtonClick()
        setCameraState((prev) => ({
          ...prev,
          lensReleased: true,
          aeAfLocked: false,
          afLockedUntil: 0,
          isRecording: false,
          recordStartedAt: null,
          selfTimerSeconds: null,
          liveZoom: 1,
        }))
        return
      }
      if (
        current.lensReleased &&
        ['shutter', 'record', 'af-on'].includes(control)
      ) {
        showActionFeedback('ATTACH LENS')
        return
      }
      // Physical vari-angle screen hinge works whether camera is ON or OFF
      if (control === 'screen-hinge') {
        const nextFlipped = !current.screenFlipped
        nikonAudio.playButtonClick()
        setCameraState((prev) => ({
          ...prev,
          screenFlipped: nextFlipped,
        }))
        showActionFeedback(
          nextFlipped ? 'VARI-ANGLE OPEN' : 'VARI-ANGLE CLOSED',
        )
        return
      }

      // Power switch works even when powered off
      if (control === 'power') {
        cancelShots()
        const nextOn = !current.poweredOn
        nikonAudio.playPower(nextOn)
        setCameraState((prev) => ({
          ...prev,
          poweredOn: nextOn,
          screenMode: 'live',
          isRecording: false,
          recordStartedAt: null,
          pendingDelete: false,
          selfTimerSeconds: null,
          liveZoom: 1,
          aeAfLocked: false,
          bootingUntil: nextOn ? now + 650 : 0,
        }))
        showActionFeedback(nextOn ? 'POWER ON' : 'POWER OFF')
        return
      }

      if (!current.poweredOn) {
        nikonAudio.playButtonClick()
        showActionFeedback('CAMERA OFF')
        return
      }

      if (current.pendingDelete && control !== 'delete') {
        setCameraState((prev) => ({ ...prev, pendingDelete: false }))
        showActionFeedback('DELETE CANCELLED')
        return
      }
      if (
        current.screenMode === 'playback' &&
        (control.startsWith('dpad-') ||
          ['disp', 'zoom-in', 'zoom-out', 'ok', 'release-mode'].includes(
            control,
          ))
      ) {
        nikonAudio.playButtonClick()
        setCameraState((prev) => playbackControl(prev, control))
        if (control === 'release-mode' && current.photos.length)
          showActionFeedback(
            current.photos[current.playbackIndex]?.protected
              ? 'UNPROTECTED'
              : 'PROTECTED',
          )
        return
      }
      const applySetting = (label: string) => {
        const next = changeSetting(current, label)
        if (next !== current) setCameraState(next)
        else
          showActionFeedback(
            label === 'View memory card info' || label === 'Destination'
              ? `SD 1 · ${current.photos.length} JPG`
              : `${label} · UNAVAILABLE`,
          )
      }
      const fireSingleShot = () => {
        const snapState = cameraStateRef.current
        if (
          !snapState.poweredOn ||
          snapState.videoMode ||
          snapState.lensReleased
        )
          return
        const shotTime = Date.now()
        nikonAudio.playShutter(snapState.silentShutter)
        const photo = captureCameraPhoto(snapState)
        setCameraState((prev) => ({
          ...prev,
          screenMode: 'live',
          pendingDelete: false,
          selfTimerSeconds: null,
          shutterFlashUntil: shotTime + 110,
          photos: [photo, ...prev.photos],
          playbackIndex: 0,
        }))
        showActionFeedback(
          `${photo.filename} · ${photo.shutter} F${photo.aperture.toFixed(1)}`,
        )
      }

      switch (control) {
        case 'capture-selector': {
          cancelShots()
          nikonAudio.playButtonClick()
          setCameraState((prev) => ({
            ...prev,
            screenMode: 'live',
            videoMode: !prev.videoMode,
            isRecording: false,
            recordStartedAt: null,
            liveZoom: 1,
            selfTimerSeconds: null,
            iMenuIndex: 0,
          }))
          showActionFeedback(current.videoMode ? 'PHOTO' : 'VIDEO')
          break
        }
        case 'shutter': {
          if (current.videoMode) {
            showActionFeedback('VIDEO · USE REC')
            break
          }
          if (current.releaseMode === 'TIMER') {
            if (current.selfTimerSeconds !== null) break
            nikonAudio.playTimerBeep(false)
            setCameraState((prev) => ({
              ...prev,
              screenMode: 'live',
              selfTimerSeconds: 2,
            }))
            showActionFeedback('SELF-TIMER 2s')
            shotTimers.current.push(
              window.setTimeout(() => {
                nikonAudio.playTimerBeep(true)
                setCameraState((prev) => ({ ...prev, selfTimerSeconds: 1 }))
              }, 1000),
            )
            shotTimers.current.push(
              window.setTimeout(() => {
                fireSingleShot()
              }, 2000),
            )
          } else if (
            current.releaseMode === 'CL' ||
            current.releaseMode === 'CH'
          ) {
            const interval = current.releaseMode === 'CH' ? 140 : 240
            fireSingleShot()
            cancelShots()
            shotTimers.current.push(
              window.setTimeout(fireSingleShot, interval),
              window.setTimeout(fireSingleShot, interval * 2),
            )
          } else {
            fireSingleShot()
          }
          break
        }
        case 'fn1': {
          nikonAudio.playButtonClick()
          const idx = WHITE_BALANCES.findIndex(
            (item) => item.id === current.whiteBalance,
          )
          const next = WHITE_BALANCES[(idx + 1) % WHITE_BALANCES.length]
          if (next) {
            setCameraState((prev) => ({ ...prev, whiteBalance: next.id }))
            showActionFeedback(`Fn1 · WB ${next.shortLabel}`)
          }
          break
        }
        case 'fn2': {
          nikonAudio.playButtonClick()
          const nextFocus =
            FOCUS_MODES[
              (FOCUS_MODES.indexOf(current.focusMode) + 1) % FOCUS_MODES.length
            ] ?? 'AF-S'
          setCameraState((prev) => ({ ...prev, focusMode: nextFocus }))
          showActionFeedback(`Fn2 · ${nextFocus}`)
          break
        }
        case 'sub-selector': {
          nikonAudio.playAfConfirm()
          const nextLock = !current.aeAfLocked
          setCameraState((prev) => ({
            ...prev,
            aeAfLocked: nextLock,
            afLockedUntil: nextLock ? now + 950 : 0,
          }))
          showActionFeedback(nextLock ? 'AE-L / AF-L ON' : 'AE-L / AF-L OFF')
          break
        }
        case 'evf': {
          nikonAudio.playButtonClick()
          setActivePreset('rear')
          viewerRef.current?.applyPreset('rear')
          showActionFeedback('MONITOR VIEW')
          break
        }
        case 'af-on': {
          nikonAudio.playAfConfirm()
          setCameraState((prev) => ({
            ...prev,
            screenMode: 'live',
            afLockedUntil: now + 950,
          }))
          showActionFeedback('AF LOCKED')
          break
        }
        case 'lcd': {
          if (
            current.screenMode === 'playback' &&
            lcdUv &&
            current.thumbnails > 1
          ) {
            const cols = thumbnailColumns(current.thumbnails)
            const idx =
              Math.floor(current.playbackIndex / current.thumbnails) *
                current.thumbnails +
              Math.floor((lcdUv.y * current.thumbnails) / cols) * cols +
              Math.floor(lcdUv.x * cols)
            if (current.photos[idx])
              setCameraState((prev) => ({
                ...prev,
                playbackIndex: idx,
                thumbnails: 1,
              }))
          } else if (current.screenMode === 'live') {
            nikonAudio.playAfConfirm()
            setCameraState((prev) => ({
              ...prev,
              focusPoint: lcdUv
                ? {
                    x: Math.min(0.85, Math.max(0.15, lcdUv.x)),
                    y: Math.min(0.82, Math.max(0.18, lcdUv.y)),
                  }
                : prev.focusPoint,
              afLockedUntil: now + 950,
            }))
            showActionFeedback('TOUCH AF')
          } else if (current.screenMode === 'menu' && lcdUv) {
            nikonAudio.playButtonClick()
            // Left 7-tab rail (first ~10% of LCD width)
            if (lcdUv.x * 960 < 92) {
              const tabIdx = Math.min(
                MENU_TABS.length - 1,
                Math.max(0, Math.floor(lcdUv.y * MENU_TABS.length)),
              )
              setCameraState((prev) => ({
                ...prev,
                menuTabIndex: tabIdx,
                menuIndex: 0,
              }))
              showActionFeedback(MENU_TABS[tabIdx]?.title ?? 'MENU')
            } else if (lcdUv.y * 640 >= 66) {
              const activeTab = MENU_TABS[current.menuTabIndex] ?? MENU_TABS[0]
              const rows = getMenuRowsForTab(activeTab.id)
              const rowIdx = Math.min(
                rows.length - 1,
                Math.max(0, Math.floor((lcdUv.y * 640 - 66) / 68)),
              )
              if (lcdUv.y * 640 >= 66 + 68 * rows.length) break
              if (rowIdx === current.menuIndex) applySetting(rows[rowIdx].label)
              else setCameraState((prev) => ({ ...prev, menuIndex: rowIdx }))
            }
          } else if (
            current.screenMode === 'imenu' &&
            lcdUv &&
            lcdUv.y * 640 >= 396 &&
            lcdUv.y * 640 < 588
          ) {
            nikonAudio.playButtonClick()
            const col = Math.min(
              5,
              Math.max(0, Math.floor(((lcdUv.x * 960 - 16) * 6) / 928)),
            )
            const row = lcdUv.y * 640 >= 492 ? 1 : 0
            const idx = row * 6 + col
            if (idx === current.iMenuIndex)
              applySetting(quickSettings(current)[idx][0])
            else setCameraState((prev) => ({ ...prev, iMenuIndex: idx }))
          } else {
            nikonAudio.playButtonClick()
          }
          break
        }
        case 'iso': {
          nikonAudio.playButtonClick()
          const nextIdx = (current.isoIndex + 1) % ISO_VALUES.length
          setCameraState((prev) => ({ ...prev, isoIndex: nextIdx }))
          showActionFeedback(`ISO ${ISO_VALUES[nextIdx]}`)
          break
        }
        case 'ev': {
          nikonAudio.playButtonClick()
          const nextStep = current.evStep >= 9 ? -9 : current.evStep + 1
          setCameraState((prev) => ({ ...prev, evStep: nextStep }))
          showActionFeedback(`EV ${formatEv(nextStep)}`)
          break
        }
        case 'picture-control': {
          nikonAudio.playButtonClick()
          const idx = PICTURE_CONTROLS.findIndex(
            (p) => p.id === current.pictureControl,
          )
          const next = PICTURE_CONTROLS[(idx + 1) % PICTURE_CONTROLS.length]
          if (next) {
            setCameraState((prev) => ({ ...prev, pictureControl: next.id }))
            showActionFeedback(`PC · ${next.id} ${next.label}`)
          }
          break
        }
        case 'disp': {
          nikonAudio.playButtonClick()
          const nextMode =
            DISPLAY_MODES[
              (DISPLAY_MODES.indexOf(current.displayMode) + 1) %
                DISPLAY_MODES.length
            ] ?? 'standard'
          setCameraState((prev) => ({
            ...prev,
            screenMode: 'live',
            displayMode: nextMode,
          }))
          showActionFeedback(`DISP · ${nextMode.toUpperCase()}`)
          break
        }
        case 'release-mode': {
          nikonAudio.playButtonClick()
          const nextRelease =
            RELEASE_MODES[
              (RELEASE_MODES.indexOf(current.releaseMode) + 1) %
                RELEASE_MODES.length
            ] ?? 'S'
          setCameraState((prev) => ({ ...prev, releaseMode: nextRelease }))
          showActionFeedback(`RELEASE · ${nextRelease}`)
          break
        }
        case 'i-menu': {
          nikonAudio.playButtonClick()
          const nextScreen = current.screenMode === 'imenu' ? 'live' : 'imenu'
          setCameraState((prev) => ({ ...prev, screenMode: nextScreen }))
          showActionFeedback(nextScreen === 'imenu' ? 'i MENU' : 'LIVE VIEW')
          break
        }
        case 'menu': {
          nikonAudio.playButtonClick()
          const nextScreen = current.screenMode === 'menu' ? 'live' : 'menu'
          setCameraState((prev) => ({ ...prev, screenMode: nextScreen }))
          showActionFeedback(nextScreen === 'menu' ? 'MENU' : 'LIVE VIEW')
          break
        }
        case 'playback': {
          nikonAudio.playButtonClick()
          const nextScreen =
            current.screenMode === 'playback' ? 'live' : 'playback'
          setCameraState((prev) => ({
            ...prev,
            screenMode: nextScreen,
            thumbnails: 1,
            playbackIndex: 0,
            playbackCenter: { x: 0.5, y: 0.5 },
            pendingDelete: false,
            playbackZoom: 1,
          }))
          showActionFeedback(
            nextScreen === 'playback' ? 'PLAYBACK' : 'LIVE VIEW',
          )
          break
        }
        case 'delete': {
          nikonAudio.playButtonClick()
          if (current.screenMode === 'playback' && current.photos.length > 0) {
            if (current.photos[current.playbackIndex]?.protected) {
              showActionFeedback('PROTECTED')
              break
            }
            if (!current.pendingDelete) {
              setCameraState((prev) => ({ ...prev, pendingDelete: true }))
              showActionFeedback('PRESS DEL AGAIN TO DELETE')
            } else {
              setCameraState((prev) => {
                const nextPhotos = prev.photos.filter(
                  (_, i) => i !== prev.playbackIndex,
                )
                return {
                  ...prev,
                  pendingDelete: false,
                  photos: nextPhotos,
                  playbackIndex: Math.min(
                    prev.playbackIndex,
                    Math.max(0, nextPhotos.length - 1),
                  ),
                  playbackZoom: 1,
                }
              })
              showActionFeedback('DELETED')
            }
          }
          break
        }
        case 'zoom-in':
        case 'zoom-out': {
          nikonAudio.playButtonClick()
          if (current.screenMode === 'live') {
            setCameraState((prev) => ({
              ...prev,
              liveZoom: Math.max(
                1,
                Math.min(16, prev.liveZoom * (control === 'zoom-in' ? 2 : 0.5)),
              ),
            }))
          } else if (control === 'zoom-out') {
            const row = getMenuRowsForTab(MENU_TABS[current.menuTabIndex].id)[
              current.menuIndex
            ]
            showActionFeedback(
              current.screenMode === 'imenu'
                ? quickSettings(current)[current.iMenuIndex][0]
                : `${row.label} · ${row.getValue(current)}`,
            )
          }
          break
        }
        case 'record': {
          if (!current.videoMode) {
            showActionFeedback('SELECT VIDEO MODE')
            break
          }
          const nextRec = !current.isRecording
          nikonAudio.playRecord(nextRec)
          setCameraState((prev) => ({
            ...prev,
            screenMode: 'live',
            isRecording: nextRec,
            recordStartedAt: nextRec ? now : null,
          }))
          showActionFeedback(nextRec ? 'REC START' : 'REC STOP')
          break
        }
        case 'ok': {
          nikonAudio.playButtonClick()
          if (current.screenMode === 'imenu') {
            applySetting(quickSettings(current)[current.iMenuIndex][0])
          } else if (current.screenMode === 'menu') {
            applySetting(
              getMenuRowsForTab(MENU_TABS[current.menuTabIndex].id)[
                current.menuIndex
              ].label,
            )
          } else if (current.screenMode === 'live') {
            setCameraState((prev) => ({
              ...prev,
              focusPoint: { x: 0.5, y: 0.5 },
            }))
            showActionFeedback('AF CENTER')
          }
          break
        }
        case 'dpad-up':
        case 'dpad-down':
        case 'dpad-left':
        case 'dpad-right': {
          nikonAudio.playButtonClick()
          if (current.screenMode === 'imenu') {
            const delta =
              control === 'dpad-right'
                ? 1
                : control === 'dpad-left'
                  ? -1
                  : control === 'dpad-down'
                    ? 6
                    : -6
            setCameraState((prev) => ({
              ...prev,
              iMenuIndex: (prev.iMenuIndex + delta + 12) % 12,
            }))
          } else if (current.screenMode === 'menu') {
            const activeTab = MENU_TABS[current.menuTabIndex] ?? MENU_TABS[0]
            const rowCount = getMenuRowsForTab(activeTab.id).length
            if (control === 'dpad-left' || control === 'dpad-right') {
              const tabDelta = control === 'dpad-right' ? 1 : -1
              setCameraState((prev) => ({
                ...prev,
                menuTabIndex:
                  (prev.menuTabIndex + tabDelta + MENU_TABS.length) %
                  MENU_TABS.length,
                menuIndex: 0,
              }))
            } else {
              const delta = control === 'dpad-down' ? 1 : -1
              setCameraState((prev) => ({
                ...prev,
                menuIndex: (prev.menuIndex + delta + rowCount) % rowCount,
              }))
            }
          } else if (current.screenMode === 'live') {
            if (current.area === 'Auto' && current.liveZoom === 1) break
            const dx =
              control === 'dpad-right'
                ? 0.08
                : control === 'dpad-left'
                  ? -0.08
                  : 0
            const dy =
              control === 'dpad-down' ? 0.08 : control === 'dpad-up' ? -0.08 : 0
            setCameraState((prev) => ({
              ...prev,
              focusPoint: {
                x: Math.max(
                  0.15,
                  Math.min(0.85, prev.focusPoint.x + dx / prev.liveZoom),
                ),
                y: Math.max(
                  0.18,
                  Math.min(0.82, prev.focusPoint.y + dy / prev.liveZoom),
                ),
              },
            }))
          }
          break
        }
      }
    },
    [captureCameraPhoto, showActionFeedback, cancelShots],
  )

  const handleDialScroll = useCallback(
    (
      dial: 'mode-dial' | 'main-dial' | 'sub-dial' | 'zoom-ring',
      direction: 1 | -1,
    ) => {
      const current = cameraStateRef.current
      if (!current.poweredOn || current.pendingDelete) return

      if (dial === 'zoom-ring') {
        const curFocal = current.focalLength ?? 24
        const nextFocal = Math.max(24, Math.min(200, curFocal + direction * 4))
        if (nextFocal !== curFocal) {
          nikonAudio.playDialClick()
          setCameraState((prev) => ({ ...prev, focalLength: nextFocal }))
          showActionFeedback(`ZOOM · ${nextFocal}mm`)
        }
        return
      }

      nikonAudio.playDialClick()

      if (dial === 'mode-dial') {
        const nextStep = current.modeDialStep + direction
        const nextMode =
          SHOOTING_MODES[
            ((nextStep % SHOOTING_MODES.length) + SHOOTING_MODES.length) %
              SHOOTING_MODES.length
          ] ?? 'A'
        setCameraState((prev) => ({
          ...prev,
          mode: nextMode,
          modeDialStep: nextStep,
        }))
        showActionFeedback(`MODE · ${nextMode}`)
        return
      }

      if (dial === 'main-dial') {
        const nextDialStep = current.mainDialStep + direction
        if (current.screenMode === 'playback' && current.photos.length > 0) {
          const nextIdx =
            (current.playbackIndex + direction + current.photos.length) %
            current.photos.length
          setCameraState((prev) => ({
            ...prev,
            mainDialStep: nextDialStep,
            playbackIndex: nextIdx,
            playbackZoom: 1,
          }))
        } else if (current.screenMode === 'menu') {
          const activeTab = MENU_TABS[current.menuTabIndex] ?? MENU_TABS[0]
          const count = getMenuRowsForTab(activeTab.id).length
          setCameraState((prev) => ({
            ...prev,
            mainDialStep: nextDialStep,
            menuIndex: (prev.menuIndex + direction + count) % count,
          }))
        } else if (current.screenMode === 'imenu') {
          setCameraState((prev) => ({
            ...prev,
            mainDialStep: nextDialStep,
            iMenuIndex: (prev.iMenuIndex + direction + 12) % 12,
          }))
        } else {
          setCameraState((prev) => turnExposureDial(prev, true, direction))
        }
        return
      }

      // sub-dial
      const nextDialStep = current.subDialStep + direction
      if (current.screenMode === 'menu') {
        const nextTab =
          (current.menuTabIndex + direction + MENU_TABS.length) %
          MENU_TABS.length
        setCameraState((prev) => ({
          ...prev,
          subDialStep: nextDialStep,
          menuTabIndex: nextTab,
          menuIndex: 0,
        }))
        showActionFeedback(MENU_TABS[nextTab]?.title ?? 'MENU')
      } else if (current.screenMode === 'imenu') {
        setCameraState((prev) =>
          changeSetting(prev, quickSettings(prev)[prev.iMenuIndex][0]),
        )
      } else if (current.screenMode === 'live') {
        setCameraState((prev) => turnExposureDial(prev, false, direction))
      }
    },
    [showActionFeedback],
  )

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setActivePreset(id)
    viewerRef.current?.applyPreset(id)
  }, [])

  const handleReset = useCallback(() => {
    setActivePreset('hero')
    setWireframe(false)
    viewerRef.current?.applyPreset('hero')
  }, [])

  const handleSnapshot = useCallback(() => {
    const dataUrl = viewerRef.current?.captureSnapshot()
    if (!dataUrl) return
    const link = document.createElement('a')
    link.download = `nikon-z5ii-${activePreset}.png`
    link.href = dataUrl
    link.click()
  }, [activePreset])

  // Keyboard shortcuts: 1-6 camera presets, Enter shutter, Space auto-rotate, R reset, W wireframe
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return
      }
      const preset = CAMERA_PRESETS.find((item) => item.shortcut === event.key)
      if (preset) {
        event.preventDefault()
        handleSelectPreset(preset.id)
        return
      }
      const keys: Record<string, CameraControlId> = {
        ArrowUp: 'dpad-up',
        ArrowDown: 'dpad-down',
        ArrowLeft: 'dpad-left',
        ArrowRight: 'dpad-right',
        l: 'lens-release',
        i: 'i-menu',
        m: 'menu',
        p: 'playback',
        d: 'disp',
        '+': 'zoom-in',
        '=': 'zoom-in',
        '-': 'zoom-out',
        o: 'ok',
      }
      if (keys[event.key]) {
        event.preventDefault()
        handleControlPress(keys[event.key])
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        handleControlPress(
          cameraStateRef.current.screenMode === 'live' ? 'shutter' : 'ok',
        )
      } else if (event.code === 'Space') {
        event.preventDefault()
        setAutoRotate((prev) => !prev)
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault()
        handleReset()
      } else if (event.key === 'w' || event.key === 'W') {
        event.preventDefault()
        setWireframe((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleControlPress, handleReset, handleSelectPreset])

  const latestPhoto = cameraState.photos[0]
  const activePc = getPictureControl(cameraState.pictureControl)

  return (
    <TooltipProvider delay={250}>
      <main className='text-foreground relative h-svh w-full overflow-hidden bg-[#f2f3f5] dark:bg-[#0d0e11]'>
        {/* Fullscreen Three.js Canvas */}
        <NikonViewer
          attaching={attaching}
          autoRotate={autoRotate}
          cameraState={cameraState}
          modelUrl={MODEL_URL}
          onControlPress={handleControlPress}
          onDialScroll={handleDialScroll}
          onLensMounted={() => {
            setAttaching(false)
            setCameraState((prev) => ({ ...prev, lensReleased: false }))
            nikonAudio.playButtonClick()
            showActionFeedback('LENS LOCKED')
          }}
          onLoadComplete={() => setIsLoaded(true)}
          onLoadError={(message) => setLoadError(message)}
          onLoadProgress={(pct) => setLoadProgress(pct)}
          ref={viewerRef}
          showGrid={showGrid}
          theme={studioTheme}
          videoElement={videoElement}
          webcamStatus={webcamStatus}
          wireframe={wireframe}
        />

        {/* Loading Overlay */}
        {!isLoaded && !loadError ? (
          <div className='pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#f2f3f5]/90 backdrop-blur-sm dark:bg-[#0d0e11]/90'>
            <div className='text-foreground flex items-center gap-2 text-sm font-medium'>
              <Box className='size-4 animate-pulse' />
              <span>{t('loading')}</span>
            </div>
            <div className='bg-muted h-1.5 w-48 overflow-hidden rounded-full'>
              <div
                className='bg-primary h-full rounded-full transition-[width] duration-150'
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
            <span className='text-muted-foreground text-xs tabular-nums'>
              {loadProgress}%
            </span>
          </div>
        ) : null}

        {/* Error Overlay */}
        {loadError ? (
          <div className='absolute inset-0 z-20 flex items-center justify-center bg-[#f2f3f5]/90 p-6 dark:bg-[#0d0e11]/90'>
            <div
              className={cn(
                hudSurface,
                'max-w-sm rounded-2xl p-5 text-center text-sm',
              )}
            >
              <p className='font-semibold'>{t('load-error')}</p>
              <p className='text-muted-foreground mt-1 text-xs'>{loadError}</p>
            </div>
          </div>
        ) : null}

        {/* Top HUD Bar */}
        <header className='pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 sm:p-5 [&_a]:pointer-events-auto [&_button]:pointer-events-auto'>
          {/* Left: title */}
          <div className='flex min-w-0 items-center gap-3'>
            <div className='min-w-0 leading-tight'>
              <div className='flex items-center gap-2'>
                <h1 className='truncate text-sm font-semibold tracking-tight'>
                  Nikon Z5II
                </h1>
                <Badge
                  className='border-border/80 bg-background/70 hidden items-center gap-1.5 text-[10px] font-medium sm:inline-flex'
                  variant='outline'
                >
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      cameraState.poweredOn ? 'bg-emerald-500' : 'bg-zinc-400',
                    )}
                  />
                  {cameraState.poweredOn ? t('power-on') : t('power-off')}
                </Badge>
              </div>
              <p className='text-muted-foreground truncate text-xs'>
                {cameraState.mode} · {cameraState.focalLength}
                mm · {SHUTTER_SPEEDS[cameraState.shutterIndex]} · F
                {(APERTURES[cameraState.apertureIndex] ?? 4).toFixed(1)} · ISO{' '}
                {ISO_VALUES[cameraState.isoIndex]} · {activePc.id}
              </p>
            </div>
          </div>

          {/* Right: Grouped shadcn toolbar + Theme light source toggle */}
          <div className='flex items-center gap-2'>
            <div
              className={cn(
                hudSurface,
                'flex h-10 items-center gap-1 rounded-full px-1.5',
              )}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={t('power-toggle')}
                      aria-pressed={cameraState.poweredOn}
                      className='size-8 rounded-full'
                      onClick={() => handleControlPress('power')}
                      size='icon'
                      type='button'
                      variant={cameraState.poweredOn ? 'secondary' : 'ghost'}
                    />
                  }
                >
                  <Power className='size-3.5' />
                </TooltipTrigger>
                <TooltipContent side='bottom'>
                  {t('power-toggle')}
                </TooltipContent>
              </Tooltip>

              <Separator
                className='mx-0.5 h-4! self-center!'
                orientation='vertical'
              />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={
                        autoRotate ? t('pause-rotate') : t('auto-rotate')
                      }
                      aria-pressed={autoRotate}
                      className='size-8 rounded-full'
                      onClick={() => setAutoRotate((prev) => !prev)}
                      size='icon'
                      type='button'
                      variant={autoRotate ? 'default' : 'ghost'}
                    />
                  }
                >
                  {autoRotate ? (
                    <Pause className='size-3.5' />
                  ) : (
                    <Play className='size-3.5' />
                  )}
                </TooltipTrigger>
                <TooltipContent side='bottom'>
                  {autoRotate ? t('pause-rotate') : t('auto-rotate')}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={t('wireframe')}
                      aria-pressed={wireframe}
                      className='size-8 rounded-full'
                      onClick={() => setWireframe((prev) => !prev)}
                      size='icon'
                      type='button'
                      variant={wireframe ? 'default' : 'ghost'}
                    />
                  }
                >
                  <Layers className='size-3.5' />
                </TooltipTrigger>
                <TooltipContent side='bottom'>{t('wireframe')}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={t('toggle-grid')}
                      aria-pressed={showGrid}
                      className='size-8 rounded-full'
                      onClick={() => setShowGrid((prev) => !prev)}
                      size='icon'
                      type='button'
                      variant={showGrid ? 'secondary' : 'ghost'}
                    />
                  }
                >
                  <Grid3x3 className='size-3.5' />
                </TooltipTrigger>
                <TooltipContent side='bottom'>
                  {t('toggle-grid')}
                </TooltipContent>
              </Tooltip>

              <Separator
                className='mx-0.5 h-4! self-center!'
                orientation='vertical'
              />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={t('snapshot')}
                      className='size-8 rounded-full'
                      onClick={handleSnapshot}
                      size='icon'
                      type='button'
                      variant='ghost'
                    />
                  }
                >
                  <Camera className='size-3.5' />
                </TooltipTrigger>
                <TooltipContent side='bottom'>{t('snapshot')}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={t('reset')}
                      className='size-8 rounded-full'
                      onClick={handleReset}
                      size='icon'
                      type='button'
                      variant='ghost'
                    />
                  }
                >
                  <RotateCcw className='size-3.5' />
                </TooltipTrigger>
                <TooltipContent side='bottom'>{t('reset')}</TooltipContent>
              </Tooltip>
            </div>

            <Tooltip>
              <TooltipTrigger
                render={
                  <ThemeToggle
                    className={cn(
                      buttonVariants({ size: 'icon', variant: 'outline' }),
                      hudSurface,
                      'hover:bg-muted size-10 shrink-0 rounded-full',
                    )}
                    iconClassName='size-4'
                    strokeWidth={1.75}
                  />
                }
              />
              <TooltipContent side='bottom'>
                {studioTheme === 'dark' ? tTheme('light') : tTheme('dark')}
              </TooltipContent>
            </Tooltip>
          </div>
        </header>

        {/* Webcam activation prompt or brief physical button feedback */}
        <div className='pointer-events-none absolute top-20 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 [&_button]:pointer-events-auto'>
          {cameraState.lensReleased ? (
            <div
              className={cn(
                hudSurface,
                'flex h-9 items-center gap-3 rounded-full pr-1.5 pl-3.5 text-xs whitespace-nowrap',
              )}
            >
              <span>{attaching ? t('lens-mounting') : t('lens-drag')}</span>
              <Button
                className='h-6 rounded-full px-2.5 text-xs'
                disabled={attaching}
                onClick={() => handleControlPress('lens-release')}
                size='xs'
                type='button'
              >
                {t('lens-mount')}
              </Button>
            </div>
          ) : webcamStatus === 'denied' ? (
            <div
              className={cn(
                hudSurface,
                'flex h-9 items-center gap-2 rounded-full pr-1.5 pl-3.5 text-xs',
              )}
            >
              <VideoOff className='text-muted-foreground size-3.5' />
              <span>{t('webcam-prompt')}</span>
              <Button
                className='h-6 rounded-full px-2.5 text-xs'
                onClick={() => void activateWebcam()}
                size='xs'
                type='button'
                variant='default'
              >
                {t('webcam-enable')}
              </Button>
            </div>
          ) : null}

          {cameraState.lastActionLabel ? (
            <div
              className={cn(
                hudSurface,
                'rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wide',
              )}
            >
              {cameraState.lastActionLabel}
            </div>
          ) : null}
        </div>

        {/* Captured Photo Mini Roll (bottom-left) */}
        {latestPhoto ? (
          <div className='pointer-events-none absolute bottom-5 left-4 z-10 hidden sm:block [&_a]:pointer-events-auto [&_button]:pointer-events-auto'>
            <div
              className={cn(
                hudSurface,
                'flex items-center gap-2.5 rounded-2xl p-1.5 pr-2.5',
              )}
            >
              <button
                className='relative h-10 w-14 cursor-pointer overflow-hidden rounded-xl'
                onClick={() => {
                  handleSelectPreset('rear')
                  setCameraState((prev) => ({
                    ...prev,
                    screenMode: 'playback',
                    playbackIndex: 0,
                  }))
                }}
                title={t('review-on-lcd')}
                type='button'
              >
                {/* biome-ignore lint/performance/noImgElement: in-memory JPEG data URL */}
                <img
                  alt={latestPhoto.filename}
                  className='size-full object-cover'
                  src={latestPhoto.dataUrl}
                />
              </button>
              <div className='leading-tight'>
                <p className='font-mono text-[11px] font-semibold'>
                  {latestPhoto.filename}
                </p>
                <p className='text-muted-foreground text-[10px] tabular-nums'>
                  {cameraState.photos.length} {t('shots')}
                </p>
              </div>
              <a
                aria-label={t('download-photo')}
                className={cn(
                  buttonVariants({ size: 'icon-sm', variant: 'ghost' }),
                  'rounded-full',
                )}
                download={latestPhoto.filename}
                href={latestPhoto.dataUrl}
                title={t('download-photo')}
              >
                <Download className='size-3.5' />
              </a>
            </div>
          </div>
        ) : null}

        {/* Bottom Camera Preset Dock */}
        <nav
          aria-label={t('presets.label')}
          className='pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center px-4 [&_button]:pointer-events-auto'
        >
          <div
            className={cn(
              hudSurface,
              'flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1',
            )}
          >
            {CAMERA_PRESETS.map((preset) => {
              const active = activePreset === preset.id
              return (
                <Button
                  aria-pressed={active}
                  className='h-8 shrink-0 rounded-full px-3.5 text-xs font-medium'
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset.id)}
                  size='sm'
                  type='button'
                  variant={active ? 'default' : 'ghost'}
                >
                  <span>{t(`presets.${preset.id}`)}</span>
                  <kbd
                    className={cn(
                      'ml-1.5 hidden font-mono text-[10px] sm:inline',
                      active
                        ? 'text-primary-foreground/70'
                        : 'text-muted-foreground/70',
                    )}
                  >
                    {preset.shortcut}
                  </kbd>
                </Button>
              )
            })}
          </div>
        </nav>
      </main>
    </TooltipProvider>
  )
}
