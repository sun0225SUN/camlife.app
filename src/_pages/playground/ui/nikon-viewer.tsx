'use client'

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { lensPose } from '../model/camera-controls'
import {
  type CameraControlId,
  type NikonCameraState,
  resolveCameraControl,
} from '../model/camera-engine'
import {
  type CameraPresetId,
  getCameraPreset,
  getStudioTheme,
  type StudioTheme,
} from '../model/camera-presets'
import { LCD_HEIGHT, LCD_WIDTH, renderNikonLcd } from '../model/lcd-renderer'

export interface ModelStats {
  meshes: number
  triangles: number
}

export interface NikonViewerHandle {
  applyPreset: (presetId: CameraPresetId) => void
  captureSnapshot: () => string | null
}

interface NikonViewerProps {
  modelUrl: string
  theme: StudioTheme
  autoRotate: boolean
  wireframe: boolean
  showGrid: boolean
  cameraState: NikonCameraState
  videoElement: HTMLVideoElement | null
  webcamStatus: 'idle' | 'requesting' | 'active' | 'denied'
  onLoadProgress?: (percent: number) => void
  onLoadComplete?: (stats: ModelStats) => void
  onLoadError?: (message: string) => void
  attaching: boolean
  onLensMounted: () => void
  onControlPress?: (
    control: CameraControlId,
    lcdUv?: { x: number; y: number },
  ) => void
  onDialScroll?: (
    dial: 'mode-dial' | 'main-dial' | 'sub-dial' | 'zoom-ring',
    direction: 1 | -1,
  ) => void
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

/**
 * Generates a subtle powder-coated magnesium alloy micro-grain texture
 * matching the Nikon Z5II top deck, EVF pentaprism housing, and shutter deck.
 */
function createMagnesiumGrainTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const img = ctx.createImageData(size, size)
    let seed = 9187
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      const v = 104 + Math.floor(((seed - 1) / 2147483646) * 56)
      img.data[i] = v
      img.data[i + 1] = v
      img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2.2, 2.2)
  tex.needsUpdate = true
  return tex
}

const MAGNESIUM_MESH_NAMES = new Set([
  'Top deck',
  'Top_deck',
  'Finder hood',
  'Finder_hood',
  'Shutter housing',
  'Shutter_housing',
])

/**
 * Reference ground used by Drei's Grid and THREE.InfiniteGridHelper:
 * 0.5 cells, a slightly stronger line every 1 unit, faded from the camera
 * so the horizon does not pack into a solid band.
 */
function createReferenceGround(color: string, opacity: number) {
  const geometry = new THREE.PlaneGeometry(2, 2)
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      cellSize: { value: 0.5 },
      sectionSize: { value: 1 },
      cellThickness: { value: 0.5 },
      sectionThickness: { value: 1 },
      cellColor: { value: new THREE.Color(color) },
      sectionColor: { value: new THREE.Color(color) },
      fadeDistance: { value: 40 },
      fadeStrength: { value: 1 },
      fadeFrom: { value: 1 },
      uOpacity: { value: opacity },
      infiniteGrid: { value: true },
      followCamera: { value: true },
      worldCamProjPosition: { value: new THREE.Vector3() },
      worldPlanePosition: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 localPosition;
      varying vec4 worldPosition;
      uniform vec3 worldCamProjPosition;
      uniform vec3 worldPlanePosition;
      uniform float fadeDistance;
      uniform bool infiniteGrid;
      uniform bool followCamera;

      void main() {
        localPosition = position.xzy;
        if (infiniteGrid) localPosition *= 1.0 + fadeDistance;
        worldPosition = modelMatrix * vec4(localPosition, 1.0);
        if (followCamera) {
          worldPosition.xyz += (worldCamProjPosition - worldPlanePosition);
          localPosition = (inverse(modelMatrix) * worldPosition).xyz;
        }
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 localPosition;
      varying vec4 worldPosition;
      uniform vec3 worldCamProjPosition;
      uniform float cellSize;
      uniform float sectionSize;
      uniform vec3 cellColor;
      uniform vec3 sectionColor;
      uniform float fadeDistance;
      uniform float fadeStrength;
      uniform float fadeFrom;
      uniform float cellThickness;
      uniform float sectionThickness;
      uniform float uOpacity;

      float getGrid(float size, float thickness) {
        vec2 r = localPosition.xz / size;
        vec2 grid = abs(fract(r - 0.5) - 0.5) / fwidth(r);
        float line = min(grid.x, grid.y) + 1.0 - thickness;
        return 1.0 - min(line, 1.0);
      }

      void main() {
        #include <logdepthbuf_fragment>
        float g1 = getGrid(cellSize, cellThickness);
        float g2 = getGrid(sectionSize, sectionThickness);
        vec3 from = worldCamProjPosition * vec3(fadeFrom);
        float dist = distance(from, worldPosition.xyz);
        float d = 1.0 - min(dist / fadeDistance, 1.0);
        vec3 color = mix(cellColor, sectionColor, min(1.0, sectionThickness * g2));
        gl_FragColor = vec4(color, (g1 + g2) * pow(d, fadeStrength));
        gl_FragColor.a = mix(0.75 * gl_FragColor.a, gl_FragColor.a, g2);
        gl_FragColor.a *= uOpacity;
        if (gl_FragColor.a <= 0.0) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'ReferenceGround'
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return mesh
}

function syncReferenceGround(
  grid: THREE.Mesh,
  camera: THREE.Camera,
  plane: THREE.Plane,
  up: THREE.Vector3,
  origin: THREE.Vector3,
) {
  grid.updateMatrixWorld()
  plane.setFromNormalAndCoplanarPoint(up, origin).applyMatrix4(grid.matrixWorld)
  const material = grid.material as THREE.ShaderMaterial
  plane.projectPoint(
    camera.position,
    material.uniforms.worldCamProjPosition?.value,
  )
  material.uniforms.worldPlanePosition?.value
    .set(0, 0, 0)
    .applyMatrix4(grid.matrixWorld)
}

/**
 * Wraps a symmetrical dial/ring group in a fresh pivot positioned at its exact
 * geometric Box3 center so rotating around Y (dials) or Z (lens zoom ring)
 * spins strictly in place with zero wobble or drift.
 */
function createCenteredPivot(target: THREE.Object3D): THREE.Group {
  const parent = target.parent
  if (!parent) return new THREE.Group()
  parent.updateMatrixWorld(true)
  const worldBox = new THREE.Box3().setFromObject(target)
  const worldCenter = worldBox.getCenter(new THREE.Vector3())
  const localCenter = parent.worldToLocal(worldCenter.clone())

  const pivot = new THREE.Group()
  pivot.name = `${target.name}_Pivot`
  pivot.position.copy(localCenter)
  parent.add(pivot)
  pivot.updateMatrixWorld(true)
  pivot.attach(target)
  return pivot
}

export const NikonViewer = forwardRef<NikonViewerHandle, NikonViewerProps>(
  function NikonViewer(
    {
      modelUrl,
      theme,
      autoRotate,
      wireframe,
      showGrid,
      cameraState,
      videoElement,
      webcamStatus,
      onLoadProgress,
      onLoadComplete,
      onLoadError,
      attaching,
      onLensMounted,
      onControlPress,
      onDialScroll,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [hoverControl, setHoverControl] = useState<CameraControlId | null>(
      null,
    )

    // Mutable refs read inside the WebGL init/rAF loop so React updates never recreate WebGL context
    const autoRotateRef = useRef(autoRotate)
    autoRotateRef.current = autoRotate
    const cameraStateRef = useRef(cameraState)
    cameraStateRef.current = cameraState
    const videoElementRef = useRef(videoElement)
    videoElementRef.current = videoElement
    const webcamStatusRef = useRef(webcamStatus)
    webcamStatusRef.current = webcamStatus
    const initialConfigRef = useRef({ theme, showGrid })
    initialConfigRef.current = { theme, showGrid }

    const callbacksRef = useRef({
      onLoadProgress,
      onLoadComplete,
      onLoadError,
      attaching,
      onLensMounted,
      onControlPress,
      onDialScroll,
    })
    callbacksRef.current = {
      onLoadProgress,
      onLoadComplete,
      onLoadError,
      attaching,
      onLensMounted,
      onControlPress,
      onDialScroll,
    }

    const sceneStateRef = useRef<{
      renderer: THREE.WebGLRenderer
      scene: THREE.Scene
      camera: THREE.PerspectiveCamera
      controls: OrbitControls
      ambientLight: THREE.AmbientLight
      keyLight: THREE.DirectionalLight
      fillLight: THREE.DirectionalLight
      rimLight: THREE.DirectionalLight
      shadowMaterial: THREE.ShadowMaterial
      grid: THREE.Mesh
      floorY: number
      modelRoot: THREE.Group | null
      afAssistMat: THREE.MeshStandardMaterial | null
      cardLedMat: THREE.MeshStandardMaterial | null
      captureSelector: THREE.Object3D | null
      modeDialGroup: THREE.Object3D | null
      powerSwitchGroup: THREE.Object3D | null
      mainDialGroup: THREE.Object3D | null
      subDialGroup: THREE.Object3D | null
      zoomRingGroup: THREE.Object3D | null
      telescopingGroup: THREE.Object3D | null
      articulatingScreenGroup: THREE.Object3D | null
      telescopingBaseZ: number
      modeDialAngle: number
      powerSwitchAngle: number
      mainDialAngle: number
      subDialAngle: number
      zoomRingAngle: number
      telescopingOffset: number
      screenFlipAngle: number
      pressAnim: {
        mesh: THREE.Mesh
        basePos: THREE.Vector3
        axis: THREE.Vector3
        startTime: number
        duration: number
      } | null
      transition: {
        startPos: THREE.Vector3
        endPos: THREE.Vector3
        startTarget: THREE.Vector3
        endTarget: THREE.Vector3
        startTime: number
        duration: number
      } | null
    } | null>(null)

    function startCameraTransition(
      endPos: THREE.Vector3,
      endTarget: THREE.Vector3,
      duration = 560,
    ) {
      const s = sceneStateRef.current
      if (!s) return
      s.transition = {
        startPos: s.camera.position.clone(),
        endPos,
        startTarget: s.controls.target.clone(),
        endTarget,
        startTime: performance.now(),
        duration,
      }
    }

    useImperativeHandle(ref, () => ({
      applyPreset(presetId: CameraPresetId) {
        const preset = getCameraPreset(presetId)
        startCameraTransition(
          new THREE.Vector3(...preset.position),
          new THREE.Vector3(...preset.target),
        )
      },
      captureSnapshot() {
        const s = sceneStateRef.current
        if (!s) return null
        s.renderer.render(s.scene, s.camera)
        return s.renderer.domElement.toDataURL('image/png')
      },
    }))

    // Initialize WebGL scene & load GLB once per modelUrl
    useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const initialLighting = getStudioTheme(initialConfigRef.current.theme)
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(initialLighting.background)

      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.15, 120)
      const initialPreset = getCameraPreset('hero')
      camera.position.set(...initialPreset.position)

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        logarithmicDepthBuffer: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(width, height)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = initialLighting.exposure
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFShadowMap
      renderer.domElement.style.cursor = 'grab'
      container.appendChild(renderer.domElement)

      // Offscreen canvas for live 3.2" Nikon Z5II rear LCD screen
      const lcdCanvas = document.createElement('canvas')
      lcdCanvas.width = LCD_WIDTH
      lcdCanvas.height = LCD_HEIGHT
      const lcdCtx = lcdCanvas.getContext('2d')
      const lcdTexture = new THREE.CanvasTexture(lcdCanvas)
      lcdTexture.colorSpace = THREE.SRGBColorSpace
      lcdTexture.flipY = false
      lcdTexture.anisotropy = Math.min(
        8,
        renderer.capabilities.getMaxAnisotropy(),
      )

      // Procedural micro-textures for photorealistic Nikon Z5II body finishes
      const magnesiumBumpTex = createMagnesiumGrainTexture()

      // Studio IBL environment for realistic magnesium & multi-coated glass reflections
      const pmrem = new THREE.PMREMGenerator(renderer)
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
      scene.environment = envTexture
      scene.environmentIntensity = initialLighting.envIntensity

      // Three-point studio lighting
      const ambientLight = new THREE.AmbientLight(
        '#ffffff',
        initialLighting.ambientIntensity,
      )
      scene.add(ambientLight)

      const keyLight = new THREE.DirectionalLight(
        initialLighting.keyColor,
        initialLighting.keyIntensity,
      )
      keyLight.position.set(...initialLighting.keyPosition)
      keyLight.castShadow = true
      keyLight.shadow.mapSize.set(2048, 2048)
      keyLight.shadow.camera.near = 0.5
      keyLight.shadow.camera.far = 20
      keyLight.shadow.camera.left = -3.5
      keyLight.shadow.camera.right = 3.5
      keyLight.shadow.camera.top = 3.5
      keyLight.shadow.camera.bottom = -3.5
      keyLight.shadow.bias = -0.0002
      keyLight.shadow.normalBias = 0.025
      keyLight.shadow.radius = 4
      scene.add(keyLight)
      scene.add(keyLight.target)

      const fillLight = new THREE.DirectionalLight(
        initialLighting.fillColor,
        initialLighting.fillIntensity,
      )
      fillLight.position.set(5, 2.5, 3)
      scene.add(fillLight)

      const rimLight = new THREE.DirectionalLight(
        initialLighting.rimColor,
        initialLighting.rimIntensity,
      )
      rimLight.position.set(1.5, 4, -5.5)
      scene.add(rimLight)

      // Soft shadow-catching studio floor
      const shadowMaterial = new THREE.ShadowMaterial({
        opacity: initialLighting.shadowOpacity,
      })
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        shadowMaterial,
      )
      shadowPlane.rotation.x = -Math.PI / 2
      shadowPlane.receiveShadow = true
      scene.add(shadowPlane)

      const grid = createReferenceGround(
        initialLighting.gridColor,
        initialLighting.gridOpacity,
      )
      grid.visible = initialConfigRef.current.showGrid
      scene.add(grid)
      const groundPlane = new THREE.Plane()
      const groundUp = new THREE.Vector3(0, 1, 0)
      const groundOrigin = new THREE.Vector3()

      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.06
      controls.minDistance = 1.05
      controls.maxDistance = 14
      controls.maxPolarAngle = Math.PI * 0.52
      controls.target.set(...initialPreset.target)
      controls.autoRotate = autoRotateRef.current
      controls.autoRotateSpeed = 1.15
      controls.update()

      const state = {
        renderer,
        scene,
        camera,
        controls,
        ambientLight,
        keyLight,
        fillLight,
        rimLight,
        shadowMaterial,
        grid,
        floorY: 0,
        modelRoot: null as THREE.Group | null,
        afAssistMat: null as THREE.MeshStandardMaterial | null,
        cardLedMat: null as THREE.MeshStandardMaterial | null,
        captureSelector: null as THREE.Object3D | null,
        modeDialGroup: null as THREE.Object3D | null,
        powerSwitchGroup: null as THREE.Object3D | null,
        mainDialGroup: null as THREE.Object3D | null,
        subDialGroup: null as THREE.Object3D | null,
        zoomRingGroup: null as THREE.Object3D | null,
        telescopingGroup: null as THREE.Object3D | null,
        articulatingScreenGroup: null as THREE.Object3D | null,
        telescopingBaseZ: 0,
        modeDialAngle: 0,
        powerSwitchAngle: 0,
        mainDialAngle: 0,
        subDialAngle: 0,
        zoomRingAngle: 0,
        telescopingOffset: 0,
        screenFlipAngle: 0,
        pressAnim: null as {
          mesh: THREE.Mesh
          basePos: THREE.Vector3
          axis: THREE.Vector3
          startTime: number
          duration: number
        } | null,
        transition: null as {
          startPos: THREE.Vector3
          endPos: THREE.Vector3
          startTarget: THREE.Vector3
          endTarget: THREE.Vector3
          startTime: number
          duration: number
        } | null,
      }
      sceneStateRef.current = state

      let draggingNow = false
      const setGrabbingCursor = (grabbing: boolean) => {
        draggingNow = grabbing
        setIsDragging(grabbing)
        renderer.domElement.style.cursor = grabbing ? 'grabbing' : 'grab'
        document.body.style.cursor = grabbing ? 'grabbing' : ''
      }

      const handleControlStart = () => {
        state.transition = null
        setGrabbingCursor(true)
      }
      const handleControlEnd = () => {
        setGrabbingCursor(false)
      }
      controls.addEventListener('start', handleControlStart)
      controls.addEventListener('end', handleControlEnd)

      let lens: THREE.Object3D | undefined
      const seated = new THREE.Vector3()
      const offset = new THREE.Vector3()
      let flight: { from: THREE.Vector3; start: number } | null = null
      let mounted = false
      let travel = 0
      let lastFrame = 0
      // Load GLB
      let disposed = false
      const loader = new GLTFLoader()
      loader.load(
        modelUrl,
        (gltf) => {
          if (disposed) return
          const root = gltf.scene
          lens = root.getObjectByName('LensAssembly')
          if (lens) seated.copy(lens.position)
          let meshCount = 0
          let triangleCount = 0

          root.traverse((child) => {
            if (child.name === 'CaptureSelector') state.captureSelector = child
            if (child.name === 'ModeDialGroup') state.modeDialGroup = child
            if (child.name === 'PowerSwitchGroup')
              state.powerSwitchGroup = child
            if (child.name === 'MainDialGroup') state.mainDialGroup = child
            if (child.name === 'SubDialGroup') state.subDialGroup = child
            if (child.name === 'ZoomRingGroup') state.zoomRingGroup = child
            if (child.name === 'TelescopingBarrelGroup') {
              state.telescopingGroup = child
              state.telescopingBaseZ = child.position.z
            }
            if (child.name === 'ArticulatingScreenGroup') {
              state.articulatingScreenGroup = child
            }
            if (child instanceof THREE.Mesh) {
              meshCount++
              child.castShadow = true
              child.receiveShadow = false

              // Bind live self-lit CanvasTexture to the rear 3.2" LCD monitor
              if (child.name === 'LCD') {
                const oldMat = child.material
                if (Array.isArray(oldMat)) {
                  for (const m of oldMat) m.dispose()
                } else {
                  oldMat.dispose()
                }
                child.material = new THREE.MeshBasicMaterial({
                  map: lcdTexture,
                  toneMapped: false,
                })
              }

              // Emerald-green / amber multi-coated optical AR sheen on front NIKKOR element
              if (
                child.name === 'Aspherical front element' ||
                child.name === 'Aspherical_front_element'
              ) {
                const oldMat = child.material
                if (Array.isArray(oldMat)) {
                  for (const m of oldMat) m.dispose()
                } else {
                  oldMat.dispose()
                }
                child.material = new THREE.MeshPhysicalMaterial({
                  color: '#071815',
                  roughness: 0.04,
                  metalness: 0.08,
                  clearcoat: 1.0,
                  clearcoatRoughness: 0.03,
                  iridescence: 0.92,
                  iridescenceIOR: 1.38,
                  iridescenceThicknessMinimum: 260,
                  iridescenceThicknessMaximum: 520,
                  transparent: true,
                  opacity: 0.32,
                  depthWrite: false,
                })
              }

              // Powder-coated magnesium alloy micro-grain on top deck & EVF pentaprism
              if (MAGNESIUM_MESH_NAMES.has(child.name)) {
                const baseMat = Array.isArray(child.material)
                  ? child.material[0]
                  : child.material
                if (baseMat instanceof THREE.MeshStandardMaterial) {
                  const cloned = baseMat.clone()
                  cloned.bumpMap = magnesiumBumpTex
                  cloned.bumpScale = 0.009
                  cloned.roughness = 0.42
                  cloned.metalness = 0.28
                  child.material = cloned
                }
              }

              // Keep reference to front AF-assist illuminator LED & rear Memory Card Access LED
              if (
                child.name === 'AF assist' ||
                child.name === 'AF_assist' ||
                child.name === 'CardAccessLED'
              ) {
                const baseMat = Array.isArray(child.material)
                  ? child.material[0]
                  : child.material
                if (baseMat instanceof THREE.MeshStandardMaterial) {
                  const cloned = baseMat.clone()
                  child.material = cloned
                  if (child.name === 'CardAccessLED') state.cardLedMat = cloned
                  else state.afAssistMat = cloned
                }
              }

              const geo = child.geometry
              if (geo.index) {
                triangleCount += geo.index.count / 3
              } else if (geo.attributes.position) {
                triangleCount += geo.attributes.position.count / 3
              }
            }
          })

          // Center & normalize scale to ~3.2 world units
          const rawBox = new THREE.Box3().setFromObject(root)
          const rawSize = rawBox.getSize(new THREE.Vector3())
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1
          const scale = 3.2 / maxDim
          root.scale.setScalar(scale)

          const scaledBox = new THREE.Box3().setFromObject(root)
          const center = scaledBox.getCenter(new THREE.Vector3())
          root.position.sub(center)

          const finalBox = new THREE.Box3().setFromObject(root)
          const floorY = finalBox.min.y - 0.002
          state.floorY = floorY
          shadowPlane.position.y = floorY - 0.002
          state.grid.position.y = floorY

          scene.add(root)
          state.modelRoot = root

          // Re-center symmetrical dial & lens zoom ring pivots to their exact geometric center
          if (state.modeDialGroup) {
            state.modeDialGroup = createCenteredPivot(state.modeDialGroup)
          }
          if (state.mainDialGroup) {
            state.mainDialGroup = createCenteredPivot(state.mainDialGroup)
          }
          if (state.subDialGroup) {
            state.subDialGroup = createCenteredPivot(state.subDialGroup)
          }
          if (state.zoomRingGroup) {
            state.zoomRingGroup = createCenteredPivot(state.zoomRingGroup)
          }

          callbacksRef.current.onLoadProgress?.(100)
          callbacksRef.current.onLoadComplete?.({
            meshes: meshCount,
            triangles: Math.round(triangleCount),
          })
        },
        (event) => {
          if (disposed || !event.total) return
          const pct = Math.min(
            99,
            Math.round((event.loaded / event.total) * 100),
          )
          callbacksRef.current.onLoadProgress?.(pct)
        },
        (error) => {
          if (disposed) return
          callbacksRef.current.onLoadError?.(
            error instanceof Error ? error.message : 'Failed to load 3D model',
          )
        },
      )

      // Raycasting for physical Nikon Z5II button & LCD touch interactions
      const raycaster = new THREE.Raycaster()
      const pointer = new THREE.Vector2()
      const downPos = { x: 0, y: 0 }

      const setPointer = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect()
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
      }

      const getHit = (clientX: number, clientY: number) => {
        if (!state.modelRoot) return null
        setPointer(clientX, clientY)
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObject(state.modelRoot, true)
        return hits.find((item) => item.object instanceof THREE.Mesh) ?? null
      }

      const getAncestorNames = (obj: THREE.Object3D): string[] => {
        const names: string[] = []
        let cur = obj.parent
        while (cur) {
          if (cur.name) names.push(cur.name)
          cur = cur.parent
        }
        return names
      }

      const resolveHitControl = (
        hit: THREE.Intersection | null,
      ): CameraControlId | null => {
        if (!hit) return null
        return resolveCameraControl(
          hit.object.name,
          getAncestorNames(hit.object),
        )
      }

      const isDialControl = (
        c: CameraControlId | null,
      ): c is 'mode-dial' | 'main-dial' | 'sub-dial' | 'zoom-ring' =>
        c === 'mode-dial' ||
        c === 'main-dial' ||
        c === 'sub-dial' ||
        c === 'zoom-ring'

      // Active dial/ring drag state: dragging directly on dials or the NIKKOR zoom ring
      // rotates them smoothly 1:1 without orbiting the 3D scene.
      let activeDialDrag: {
        dial: 'mode-dial' | 'main-dial' | 'sub-dial' | 'zoom-ring'
        lastX: number
        lastY: number
        accumPx: number
        moved: boolean
      } | null = null
      let dragVisualOffset = 0

      // Project the detents at the actual contact point. The raised tab and
      // the white index travel in opposite directions around the DISP key.
      const videoAngle = -0.623
      let selectorDrag: {
        id: number
        axis: THREE.Vector2
        start: number
        fraction: number
      } | null = null

      const moveSelector = (event: PointerEvent) => {
        const drag = selectorDrag
        if (!drag || drag.id !== event.pointerId) return
        const distance =
          (event.clientX - downPos.x) * drag.axis.x +
          (event.clientY - downPos.y) * drag.axis.y
        drag.fraction = THREE.MathUtils.clamp(
          drag.start + distance / Math.max(1, drag.axis.lengthSq()),
          0,
          1,
        )
      }

      const finishSelector = (event: PointerEvent, commit: boolean) => {
        if (selectorDrag?.id !== event.pointerId) return
        const video = selectorDrag.fraction > 0.5
        selectorDrag = null
        controls.enabled = true
        if (renderer.domElement.hasPointerCapture(event.pointerId)) {
          renderer.domElement.releasePointerCapture(event.pointerId)
        }
        setGrabbingCursor(false)
        if (commit && video !== cameraStateRef.current.videoMode) {
          callbacksRef.current.onControlPress?.('capture-selector')
        }
      }

      let lensDrag: {
        id: number
        depth: number
        anchor: THREE.Vector3
      } | null = null
      const looseLensHit = (hit: THREE.Intersection | null) =>
        hit &&
        lens &&
        cameraStateRef.current.lensReleased &&
        !callbacksRef.current.attaching &&
        lens.getObjectById(hit.object.id)

      const moveLens = (event: PointerEvent) => {
        if (!lensDrag || event.pointerId !== lensDrag.id || !lens?.parent)
          return
        setPointer(event.clientX, event.clientY)
        // Follow the grabbed point at its original depth, in the mount's local coordinates.
        const point = new THREE.Vector3(
          pointer.x,
          pointer.y,
          lensDrag.depth,
        ).unproject(camera)
        offset.copy(lens.parent.worldToLocal(point)).sub(lensDrag.anchor)
        offset.z = Math.max(0, offset.z)
      }

      const finishLens = (id: number) => {
        if (lensDrag?.id !== id) return
        lensDrag = null
        controls.enabled = true
        if (renderer.domElement.hasPointerCapture(id))
          renderer.domElement.releasePointerCapture(id)
        setGrabbingCursor(false)
      }

      const loseCapture = (event: PointerEvent) => {
        finishLens(event.pointerId)
        finishSelector(event, false)
      }

      const handlePointerDown = (event: PointerEvent) => {
        if (selectorDrag || lensDrag) {
          event.stopImmediatePropagation()
          return
        }
        downPos.x = event.clientX
        downPos.y = event.clientY
        if (event.button === 0) {
          const hit = getHit(event.clientX, event.clientY)
          const control = resolveHitControl(hit)
          if (hit && lens?.parent && looseLensHit(hit)) {
            event.preventDefault()
            event.stopImmediatePropagation()
            state.transition = null
            controls.enabled = false
            lensDrag = {
              id: event.pointerId,
              depth: hit.point.clone().project(camera).z,
              anchor: lens.parent.worldToLocal(hit.point.clone()).sub(offset),
            }
            renderer.domElement.setPointerCapture(event.pointerId)
            setGrabbingCursor(true)
            return
          }
          const selector = state.captureSelector
          if (control === 'capture-selector' && hit && selector?.parent) {
            event.preventDefault()
            event.stopImmediatePropagation()
            const parent = selector.parent
            const local = selector.worldToLocal(hit.point.clone())
            const rect = renderer.domElement.getBoundingClientRect()
            const project = (angle: number) => {
              const point = local
                .clone()
                .applyAxisAngle(new THREE.Vector3(0, 0, 1), angle)
                .add(selector.position)
              point.applyMatrix4(parent.matrixWorld).project(camera)
              return new THREE.Vector2(
                (point.x * rect.width) / 2,
                (-point.y * rect.height) / 2,
              )
            }
            const axis = project(videoAngle).sub(project(0))
            if (axis.length() < 14) axis.setLength(14)
            const start = cameraStateRef.current.videoMode ? 1 : 0
            selectorDrag = { id: event.pointerId, axis, start, fraction: start }
            controls.enabled = false
            state.transition = null
            renderer.domElement.setPointerCapture(event.pointerId)
            setGrabbingCursor(true)
            return
          }
          if (isDialControl(control)) {
            event.preventDefault()
            event.stopImmediatePropagation()
            controls.enabled = false
            activeDialDrag = {
              dial: control,
              lastX: event.clientX,
              lastY: event.clientY,
              accumPx: 0,
              moved: false,
            }
            dragVisualOffset = 0
            renderer.domElement.setPointerCapture(event.pointerId)
            const cursor = control === 'zoom-ring' ? 'ns-resize' : 'ew-resize'
            renderer.domElement.style.cursor = cursor
            document.body.style.cursor = cursor
            return
          }
        }
        if (event.button === 0 || event.button === 2) {
          setGrabbingCursor(true)
        }
      }

      const handlePointerMove = (event: PointerEvent) => {
        if (lensDrag) {
          moveLens(event)
          return
        }
        if (selectorDrag) {
          moveSelector(event)
          return
        }
        if (activeDialDrag) {
          event.preventDefault()
          const dx = event.clientX - activeDialDrag.lastX
          const dy = event.clientY - activeDialDrag.lastY
          activeDialDrag.lastX = event.clientX
          activeDialDrag.lastY = event.clientY
          const delta =
            activeDialDrag.dial === 'zoom-ring'
              ? Math.abs(dy) >= Math.abs(dx)
                ? -dy
                : dx
              : dx
          if (
            Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y) > 3
          ) {
            activeDialDrag.moved = true
          }
          activeDialDrag.accumPx += delta
          const stepPx =
            activeDialDrag.dial === 'mode-dial'
              ? 28
              : activeDialDrag.dial === 'zoom-ring'
                ? 8
                : 14
          dragVisualOffset = (activeDialDrag.accumPx / stepPx) * 0.45
          while (Math.abs(activeDialDrag.accumPx) >= stepPx) {
            const dir: 1 | -1 = activeDialDrag.accumPx > 0 ? 1 : -1
            activeDialDrag.accumPx -= dir * stepPx
            dragVisualOffset = (activeDialDrag.accumPx / stepPx) * 0.45
            callbacksRef.current.onDialScroll?.(activeDialDrag.dial, dir)
          }
          return
        }
        if (draggingNow || event.buttons !== 0) return
        const hit = getHit(event.clientX, event.clientY)
        const control = resolveHitControl(hit)
        if (looseLensHit(hit)) {
          setHoverControl(null)
          renderer.domElement.style.cursor = 'move'
          return
        }
        setHoverControl(control)
        renderer.domElement.style.cursor =
          control === 'zoom-ring' || control === 'capture-selector'
            ? 'ns-resize'
            : isDialControl(control)
              ? 'ew-resize'
              : control
                ? 'pointer'
                : 'grab'
      }

      const finishDialDrag = (pointerId?: number) => {
        if (!activeDialDrag) return
        if (
          pointerId !== undefined &&
          renderer.domElement.hasPointerCapture(pointerId)
        ) {
          renderer.domElement.releasePointerCapture(pointerId)
        }
        activeDialDrag = null
        dragVisualOffset = 0
        controls.enabled = true
        renderer.domElement.style.cursor = 'grab'
        document.body.style.cursor = ''
      }

      const handlePointerCancel = (event: PointerEvent) => {
        if (lensDrag) {
          finishLens(event.pointerId)
          return
        }
        finishSelector(event, false)
        finishDialDrag(event.pointerId)
        setGrabbingCursor(false)
      }

      const handlePointerUp = (event: PointerEvent) => {
        if (lensDrag) {
          moveLens(event)
          finishLens(event.pointerId)
          return
        }
        if (selectorDrag) {
          moveSelector(event)
          finishSelector(event, true)
          return
        }
        if (activeDialDrag) {
          const { dial, moved } = activeDialDrag
          finishDialDrag(event.pointerId)
          if (!moved) {
            callbacksRef.current.onDialScroll?.(dial, 1)
          }
          return
        }
        setGrabbingCursor(false)
        if (event.button !== 0) return
        const dist = Math.hypot(
          event.clientX - downPos.x,
          event.clientY - downPos.y,
        )
        if (dist > 5) return
        const hit = getHit(event.clientX, event.clientY)
        if (!hit || !(hit.object instanceof THREE.Mesh)) return

        let control = resolveHitControl(hit)
        if (!control || control === 'capture-selector') return

        // Use the entire pad for hit testing, even on a notch or a joystick stud.
        if (control === 'dpad-ring' || control === 'sub-selector') {
          const joystick = control === 'sub-selector'
          const pad =
            state.modelRoot?.getObjectByName(
              joystick ? 'Joystick' : 'SelectorPad',
            ) ?? hit.object
          const box = new THREE.Box3().setFromObject(pad)
          const center = box.getCenter(new THREE.Vector3())
          const dx = hit.point.x - center.x
          const dy = hit.point.y - center.y
          if (
            !joystick ||
            Math.hypot(dx, dy) > box.getSize(new THREE.Vector3()).x * 0.22
          ) {
            control =
              Math.abs(dy) >= Math.abs(dx)
                ? dy >= 0
                  ? 'dpad-up'
                  : 'dpad-down'
                : dx >= 0
                  ? 'dpad-left'
                  : 'dpad-right'
          }
        }

        // Physical micro-depress animation for real buttons (not LCD, hinge, or rotating dials)
        if (
          control !== 'lcd' &&
          control !== 'screen-hinge' &&
          control !== 'mode-dial' &&
          control !== 'main-dial' &&
          control !== 'sub-dial' &&
          control !== 'power' &&
          control !== 'evf'
        ) {
          if (state.pressAnim) {
            state.pressAnim.mesh.position.copy(state.pressAnim.basePos)
          }
          const isTopButton =
            control === 'shutter' ||
            control === 'record' ||
            control === 'iso' ||
            control === 'ev' ||
            control === 'picture-control'
          const isFrontButton =
            control === 'fn1' || control === 'fn2' || control === 'lens-release'
          state.pressAnim = {
            mesh: hit.object,
            basePos: hit.object.position.clone(),
            axis: isTopButton
              ? new THREE.Vector3(0, -1.1, 0)
              : isFrontButton
                ? new THREE.Vector3(0, 0, -1.0)
                : new THREE.Vector3(0, 0, 1.0),
            startTime: performance.now(),
            duration: 140,
          }
        }

        const lcdUv =
          control === 'lcd' && hit.uv
            ? {
                x: Math.max(0, Math.min(0.99999, hit.uv.x)),
                y: Math.max(0, Math.min(0.99999, hit.uv.y)),
              }
            : undefined
        callbacksRef.current.onControlPress?.(control, lcdUv)
      }

      // Capture-phase mouse-wheel handler so scrolling over Mode/Main/Sub dials or Zoom Ring
      // rolls the physical dial/ring instead of zooming OrbitControls.
      let wheelAccum = 0
      const handleWheel = (event: WheelEvent) => {
        const hit = getHit(event.clientX, event.clientY)
        const control = resolveHitControl(hit)
        if (!isDialControl(control)) {
          wheelAccum = 0
          return
        }
        event.preventDefault()
        event.stopImmediatePropagation()
        wheelAccum += event.deltaY
        const threshold = control === 'zoom-ring' ? 18 : 32
        if (Math.abs(wheelAccum) >= threshold) {
          const direction: 1 | -1 = wheelAccum > 0 ? 1 : -1
          wheelAccum = 0
          callbacksRef.current.onDialScroll?.(control, direction)
        }
      }

      renderer.domElement.addEventListener('wheel', handleWheel, {
        passive: false,
        capture: true,
      })
      renderer.domElement.addEventListener('pointerdown', handlePointerDown, {
        capture: true,
      })
      renderer.domElement.addEventListener('pointermove', handlePointerMove)
      renderer.domElement.addEventListener('pointerup', handlePointerUp)
      renderer.domElement.addEventListener('pointercancel', handlePointerCancel)
      renderer.domElement.addEventListener('lostpointercapture', loseCapture)

      // Responsive resize
      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (!entry) return
        const w = Math.max(1, Math.floor(entry.contentRect.width))
        const h = Math.max(1, Math.floor(entry.contentRect.height))
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      })
      resizeObserver.observe(container)

      // Reusable vectors for anchoring the top-right Sun/Moon light to the active viewport
      const camRight = new THREE.Vector3()
      const camUp = new THREE.Vector3()
      const camBack = new THREE.Vector3()

      // Render loop
      let frameId = 0
      const animate = (now: number) => {
        frameId = requestAnimationFrame(animate)

        if (state.transition) {
          const elapsed = now - state.transition.startTime
          const progress = Math.min(1, elapsed / state.transition.duration)
          const eased = easeOutCubic(progress)
          camera.position.lerpVectors(
            state.transition.startPos,
            state.transition.endPos,
            eased,
          )
          controls.target.lerpVectors(
            state.transition.startTarget,
            state.transition.endTarget,
            eased,
          )
          if (progress >= 1) state.transition = null
        }

        // Physical button spring-back animation
        if (state.pressAnim) {
          const elapsed = now - state.pressAnim.startTime
          const t = Math.min(1, elapsed / state.pressAnim.duration)
          const depress = Math.sin(t * Math.PI)
          state.pressAnim.mesh.position
            .copy(state.pressAnim.basePos)
            .addScaledVector(state.pressAnim.axis, depress)
          if (t >= 1) {
            state.pressAnim.mesh.position.copy(state.pressAnim.basePos)
            state.pressAnim = null
          }
        }

        // Smoothly rotate rigged Mode Dial, Power Switch, and Command Dials continuously
        const camState = cameraStateRef.current
        const elapsedMs = Math.max(0, now - lastFrame)
        lastFrame = now
        if (lens) {
          const { attaching, onLensMounted } = callbacksRef.current
          if (!attaching) mounted = false
          if (attaching && lensDrag) finishLens(lensDrag.id)
          if (attaching && !flight && offset.lengthSq() > 0) {
            flight = { from: offset.clone(), start: now }
          }
          // Return to the optical axis before inserting and twisting the bayonet.
          if (flight) {
            const t = THREE.MathUtils.smoothstep(now - flight.start, 0, 560)
            offset.copy(flight.from).multiplyScalar(1 - t)
            if (t === 1) flight = null
          }
          const target = camState.lensReleased && (!attaching || flight) ? 1 : 0
          const step = elapsedMs / 850
          travel += THREE.MathUtils.clamp(target - travel, -step, step)
          const pose = lensPose(travel)
          lens.rotation.z = pose.angle
          lens.position.copy(seated).add(offset)
          lens.position.z += pose.extension
          if (attaching && travel === 0 && !flight && !mounted) {
            mounted = true
            onLensMounted()
          }
        }
        if (state.captureSelector) {
          state.captureSelector.rotation.z = selectorDrag
            ? selectorDrag.fraction * videoAngle
            : THREE.MathUtils.damp(
                state.captureSelector.rotation.z,
                camState.videoMode ? videoAngle : 0,
                26,
                elapsedMs / 1000,
              )
        }
        if (state.modeDialGroup) {
          const liveOffset =
            activeDialDrag?.dial === 'mode-dial' ? dragVisualOffset : 0
          const targetAngle = camState.modeDialStep * (Math.PI / 4) + liveOffset
          state.modeDialAngle += (targetAngle - state.modeDialAngle) * 0.28
          state.modeDialGroup.rotation.y = state.modeDialAngle
        }
        if (state.powerSwitchGroup) {
          const targetPower = camState.poweredOn ? 0 : 0.42
          state.powerSwitchAngle +=
            (targetPower - state.powerSwitchAngle) * 0.22
          state.powerSwitchGroup.rotation.y = state.powerSwitchAngle
        }
        if (state.mainDialGroup) {
          const liveOffset =
            activeDialDrag?.dial === 'main-dial' ? dragVisualOffset : 0
          const targetMain = camState.mainDialStep * 0.42 + liveOffset
          state.mainDialAngle += (targetMain - state.mainDialAngle) * 0.3
          state.mainDialGroup.rotation.y = state.mainDialAngle
        }
        if (state.subDialGroup) {
          const liveOffset =
            activeDialDrag?.dial === 'sub-dial' ? dragVisualOffset : 0
          const targetSub = camState.subDialStep * 0.42 + liveOffset
          state.subDialAngle += (targetSub - state.subDialAngle) * 0.3
          state.subDialGroup.rotation.y = state.subDialAngle
        }
        // NIKKOR Z 24-200mm physical zoom ring rotation + telescoping front barrel extension
        const focal = camState.focalLength ?? 24
        const zoomFrac = Math.max(0, Math.min(1, (focal - 24) / 176))
        if (state.zoomRingGroup) {
          const targetZoomAngle = -zoomFrac * 2.15
          state.zoomRingAngle += (targetZoomAngle - state.zoomRingAngle) * 0.24
          state.zoomRingGroup.rotation.z = state.zoomRingAngle
        }
        if (state.telescopingGroup) {
          // Extends smoothly up to 38mm forward along lens optical +Z axis at 200mm
          const targetOffset = zoomFrac * 38
          state.telescopingOffset +=
            (targetOffset - state.telescopingOffset) * 0.18
          state.telescopingGroup.position.z =
            state.telescopingBaseZ + state.telescopingOffset
        }
        if (state.articulatingScreenGroup) {
          // Vari-angle 3.2" monitor swings smoothly outward around left hinge
          const targetFlip = camState.screenFlipped ? -2.45 : 0
          state.screenFlipAngle += (targetFlip - state.screenFlipAngle) * 0.16
          state.articulatingScreenGroup.rotation.y = state.screenFlipAngle
        }

        // Front AF-assist green illuminator glow during AF lock or self-timer countdown
        if (state.afAssistMat) {
          const nowMs = Date.now()
          const timerBlink =
            camState.selfTimerSeconds !== null &&
            Math.floor(nowMs / 180) % 2 === 0
          const afActive =
            camState.poweredOn && (nowMs < camState.afLockedUntil || timerBlink)
          state.afAssistMat.emissive.set(afActive ? '#4ade80' : '#000000')
          state.afAssistMat.emissiveIntensity = afActive ? 2.4 : 0
        }

        // Rear Memory Card Access LED blinks green briefly after capturing a photo
        if (state.cardLedMat) {
          const nowMs = Date.now()
          const writing =
            camState.poweredOn && nowMs < camState.shutterFlashUntil + 550
          const ledOn = writing && Math.floor(nowMs / 90) % 2 === 0
          state.cardLedMat.emissive.set(ledOn ? '#22c55e' : '#000000')
          state.cardLedMat.emissiveIntensity = ledOn ? 3.2 : 0
        }

        // Live-update rear 3.2" LCD CanvasTexture
        if (lcdCtx) {
          renderNikonLcd(
            lcdCtx,
            cameraStateRef.current,
            videoElementRef.current,
            webcamStatusRef.current,
            Date.now(),
          )
          lcdTexture.needsUpdate = true
        }

        controls.autoRotate =
          autoRotateRef.current && !state.transition && !lensDrag
        controls.update()
        syncReferenceGround(
          state.grid,
          camera,
          groundPlane,
          groundUp,
          groundOrigin,
        )

        // Anchor key light to the top-right Sun/Moon button in viewport space
        camera.updateMatrixWorld()
        camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize()
        camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize()
        camBack.setFromMatrixColumn(camera.matrixWorld, 2).normalize()

        keyLight.position
          .copy(controls.target)
          .addScaledVector(camRight, 5.0)
          .addScaledVector(camUp, 5.2)
          .addScaledVector(camBack, 2.4)
        keyLight.position.y = Math.max(keyLight.position.y, 2.4)
        keyLight.target.position.copy(controls.target)
        keyLight.target.updateMatrixWorld()

        fillLight.position
          .copy(controls.target)
          .addScaledVector(camRight, -4.5)
          .addScaledVector(camUp, 2.2)
          .addScaledVector(camBack, 3.0)

        rimLight.position
          .copy(controls.target)
          .addScaledVector(camRight, -2.5)
          .addScaledVector(camUp, 3.8)
          .addScaledVector(camBack, -4.5)

        renderer.render(scene, camera)
      }
      frameId = requestAnimationFrame(animate)

      return () => {
        disposed = true
        cancelAnimationFrame(frameId)
        resizeObserver.disconnect()
        document.body.style.cursor = ''
        controls.removeEventListener('start', handleControlStart)
        controls.removeEventListener('end', handleControlEnd)
        renderer.domElement.removeEventListener('wheel', handleWheel, {
          capture: true,
        })
        renderer.domElement.removeEventListener(
          'pointerdown',
          handlePointerDown,
          { capture: true },
        )
        renderer.domElement.removeEventListener(
          'pointermove',
          handlePointerMove,
        )
        renderer.domElement.removeEventListener('pointerup', handlePointerUp)
        renderer.domElement.removeEventListener(
          'pointercancel',
          handlePointerCancel,
        )
        renderer.domElement.removeEventListener(
          'lostpointercapture',
          loseCapture,
        )
        controls.dispose()
        lcdTexture.dispose()
        magnesiumBumpTex.dispose()
        envTexture.dispose()
        pmrem.dispose()
        const modelTextures = new Set<THREE.Texture>()
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose()
            const materials = Array.isArray(obj.material)
              ? obj.material
              : [obj.material]
            for (const mat of materials) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                if (mat.map) modelTextures.add(mat.map)
                if (mat.normalMap) modelTextures.add(mat.normalMap)
              }
              mat.dispose()
            }
          }
        })
        for (const texture of modelTextures) texture.dispose()
        renderer.dispose()
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
        sceneStateRef.current = null
      }
    }, [modelUrl])

    // Sync light/dark studio theme dynamically without recreating WebGL context
    useEffect(() => {
      const s = sceneStateRef.current
      if (!s) return
      const cfg = getStudioTheme(theme)
      s.scene.background = new THREE.Color(cfg.background)
      s.scene.environmentIntensity = cfg.envIntensity
      s.renderer.toneMappingExposure = cfg.exposure
      s.ambientLight.intensity = cfg.ambientIntensity
      s.keyLight.color.set(cfg.keyColor)
      s.keyLight.intensity = cfg.keyIntensity
      s.keyLight.position.set(...cfg.keyPosition)
      s.fillLight.color.set(cfg.fillColor)
      s.fillLight.intensity = cfg.fillIntensity
      s.rimLight.color.set(cfg.rimColor)
      s.rimLight.intensity = cfg.rimIntensity
      s.shadowMaterial.opacity = cfg.shadowOpacity

      const gridMaterial = s.grid.material
      if (gridMaterial instanceof THREE.ShaderMaterial) {
        const cell = gridMaterial.uniforms.cellColor?.value
        const section = gridMaterial.uniforms.sectionColor?.value
        if (cell instanceof THREE.Color) cell.set(cfg.gridColor)
        if (section instanceof THREE.Color) section.set(cfg.gridColor)
        const opacity = gridMaterial.uniforms.uOpacity
        if (opacity) opacity.value = cfg.gridOpacity
      }
    }, [theme])

    // Sync grid visibility
    useEffect(() => {
      const s = sceneStateRef.current
      if (!s) return
      s.grid.visible = showGrid
    }, [showGrid])

    // Sync wireframe mode
    useEffect(() => {
      const s = sceneStateRef.current
      if (!s?.modelRoot) return
      s.modelRoot.traverse((child) => {
        if (child instanceof THREE.Mesh && child.name !== 'LCD') {
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material]
          for (const mat of mats) {
            if ('wireframe' in mat) {
              ;(mat as THREE.MeshStandardMaterial).wireframe = wireframe
            }
          }
        }
      })
    }, [wireframe])

    return (
      <div
        className={
          isDragging
            ? 'size-full cursor-grabbing select-none'
            : hoverControl
              ? 'size-full cursor-pointer select-none active:cursor-grabbing'
              : 'size-full cursor-grab select-none active:cursor-grabbing'
        }
        ref={containerRef}
      />
    )
  },
)
