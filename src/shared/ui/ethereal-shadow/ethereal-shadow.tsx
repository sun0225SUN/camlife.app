'use client'

import { animate, useMotionValue } from 'motion/react'
import { type CSSProperties, useEffect, useId, useRef } from 'react'

function mapRange(
  value: number,
  fromLow: number,
  fromHigh: number,
  toLow: number,
  toHigh: number,
) {
  if (fromLow === fromHigh) return toLow
  const percentage = (value - fromLow) / (fromHigh - fromLow)
  return toLow + percentage * (toHigh - toLow)
}

export function EtherealShadow({
  sizing = 'fill',
  color = 'rgba(128, 128, 128, 1)',
  animation,
  noise,
  style,
  className,
}: {
  sizing?: 'fill' | 'stretch'
  color?: string
  animation?: { scale: number; speed: number }
  noise?: { opacity: number; scale: number }
  style?: CSSProperties
  className?: string
}) {
  const id = `shadowoverlay-${useId().replace(/:/g, '')}`
  const animationEnabled = Boolean(animation && animation.scale > 0)
  const feColorMatrixRef = useRef<SVGFEColorMatrixElement>(null)
  const hueRotate = useMotionValue(180)
  const displacementScale = animation
    ? mapRange(animation.scale, 1, 100, 20, 100)
    : 0
  const animationDuration = animation
    ? mapRange(animation.speed, 1, 100, 1000, 50)
    : 1

  useEffect(() => {
    if (!feColorMatrixRef.current || !animationEnabled) return
    hueRotate.set(0)
    const controls = animate(hueRotate, 360, {
      duration: animationDuration / 25,
      repeat: Infinity,
      repeatType: 'loop',
      ease: 'linear',
      onUpdate: (value) => {
        feColorMatrixRef.current?.setAttribute('values', String(value))
      },
    })
    return () => controls.stop()
  }, [animationEnabled, animationDuration, hueRotate])

  return (
    <div
      className={className}
      style={{
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -displacementScale,
          filter: animationEnabled ? `url(#${id}) blur(4px)` : 'none',
        }}
      >
        {animationEnabled && animation ? (
          <svg aria-hidden='true' style={{ position: 'absolute' }}>
            <defs>
              <filter id={id}>
                <feTurbulence
                  result='undulation'
                  numOctaves='2'
                  baseFrequency={`${mapRange(animation.scale, 0, 100, 0.001, 0.0005)},${mapRange(animation.scale, 0, 100, 0.004, 0.002)}`}
                  seed='0'
                  type='turbulence'
                />
                <feColorMatrix
                  ref={feColorMatrixRef}
                  in='undulation'
                  type='hueRotate'
                  values='180'
                />
                <feColorMatrix
                  in='dist'
                  result='circulation'
                  type='matrix'
                  values='4 0 0 0 1  4 0 0 0 1  4 0 0 0 1  1 0 0 0 0'
                />
                <feDisplacementMap
                  in='SourceGraphic'
                  in2='circulation'
                  scale={displacementScale}
                  result='dist'
                />
                <feDisplacementMap
                  in='dist'
                  in2='undulation'
                  scale={displacementScale}
                  result='output'
                />
              </filter>
            </defs>
          </svg>
        ) : null}
        <div
          style={{
            backgroundColor: color,
            maskImage:
              "url('https://framerusercontent.com/images/ceBGguIpUU8luwByxuQz79t7To.png')",
            maskSize: sizing === 'stretch' ? '100% 100%' : 'cover',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            width: '100%',
            height: '100%',
          }}
        />
      </div>
      {noise && noise.opacity > 0 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'url("https://framerusercontent.com/images/g0QcWrxr87K0ufOxIUFBakwYA8.png")',
            backgroundSize: noise.scale * 200,
            backgroundRepeat: 'repeat',
            opacity: noise.opacity / 2,
          }}
        />
      ) : null}
    </div>
  )
}
