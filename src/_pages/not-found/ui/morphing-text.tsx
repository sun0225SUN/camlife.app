'use client'

import { useCallback, useEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'

const morphTime = 1.5
const cooldownTime = 0.5

function useMorphingText(texts: string[]) {
  const textIndexRef = useRef(0)
  const morphRef = useRef(0)
  const cooldownRef = useRef(0)
  const timeRef = useRef(new Date())
  const text1Ref = useRef<HTMLSpanElement>(null)
  const text2Ref = useRef<HTMLSpanElement>(null)

  const setStyles = useCallback(
    (fraction: number) => {
      const [current1, current2] = [text1Ref.current, text2Ref.current]
      if (!current1 || !current2) return

      current2.style.filter = `blur(${Math.min(8 / fraction - 8, 100)}px)`
      current2.style.opacity = `${fraction ** 0.4 * 100}%`

      const invertedFraction = 1 - fraction
      current1.style.filter = `blur(${Math.min(8 / invertedFraction - 8, 100)}px)`
      current1.style.opacity = `${invertedFraction ** 0.4 * 100}%`

      current1.textContent = texts[textIndexRef.current % texts.length] ?? ''
      current2.textContent =
        texts[(textIndexRef.current + 1) % texts.length] ?? ''
    },
    [texts],
  )

  const doMorph = useCallback(() => {
    morphRef.current -= cooldownRef.current
    cooldownRef.current = 0

    let fraction = morphRef.current / morphTime

    if (fraction > 1) {
      cooldownRef.current = cooldownTime
      fraction = 1
    }

    setStyles(fraction)

    if (fraction === 1) {
      textIndexRef.current++
    }
  }, [setStyles])

  const doCooldown = useCallback(() => {
    morphRef.current = 0
    const [current1, current2] = [text1Ref.current, text2Ref.current]
    if (current1 && current2) {
      current2.style.filter = 'none'
      current2.style.opacity = '100%'
      current1.style.filter = 'none'
      current1.style.opacity = '0%'
    }
  }, [])

  useEffect(() => {
    const [current1, current2] = [text1Ref.current, text2Ref.current]
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (reducedMotion) {
      if (current1) {
        current1.textContent = texts[0] ?? ''
        current1.style.filter = 'none'
        current1.style.opacity = '100%'
      }
      if (current2) {
        current2.textContent = ''
        current2.style.filter = 'none'
        current2.style.opacity = '0%'
      }
      return
    }

    let animationFrameId = 0

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      const newTime = new Date()
      const dt = (newTime.getTime() - timeRef.current.getTime()) / 1000
      timeRef.current = newTime

      cooldownRef.current -= dt

      if (cooldownRef.current <= 0) doMorph()
      else doCooldown()
    }

    animate()
    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [doCooldown, doMorph, texts])

  return { text1Ref, text2Ref }
}

function Texts({ texts }: { texts: string[] }) {
  const { text1Ref, text2Ref } = useMorphingText(texts)
  return (
    <>
      <span
        className='absolute inset-x-0 top-0 m-auto inline-block w-full'
        ref={text1Ref}
      />
      <span
        className='absolute inset-x-0 top-0 m-auto inline-block w-full'
        ref={text2Ref}
      />
    </>
  )
}

function SvgFilters() {
  return (
    <svg
      id='not-found-filters'
      className='fixed h-0 w-0'
      preserveAspectRatio='xMidYMid slice'
      aria-hidden='true'
    >
      <title>Text threshold</title>
      <defs>
        <filter id='not-found-threshold'>
          <feColorMatrix
            in='SourceGraphic'
            type='matrix'
            values='1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  0 0 0 255 -140'
          />
        </filter>
      </defs>
    </svg>
  )
}

export function MorphingText({
  texts,
  className,
}: {
  className?: string
  texts: string[]
}) {
  return (
    <div
      className={cn(
        'relative mx-auto h-16 w-full max-w-3xl text-center font-sans text-[40pt] leading-none font-bold filter-[url(#not-found-threshold)_blur(0.6px)] md:h-24 lg:text-[6rem]',
        className,
      )}
    >
      <Texts texts={texts} />
      <SvgFilters />
    </div>
  )
}
