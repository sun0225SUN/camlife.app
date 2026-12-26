'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'

const transition = {
  type: 'tween' as const,
  ease: 'easeOut' as const,
  duration: 0.15,
}

export function SettingsTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  const reduceMotion = useReducedMotion()
  const navRef = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([])
  const [indicator, setIndicator] = useState({ x: 0, width: 0 })
  const selectedIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.value === value),
  )

  const measure = useCallback(() => {
    const nav = navRef.current
    const label = labelRefs.current[selectedIndex]
    if (!nav || !label) return
    const navRect = nav.getBoundingClientRect()
    const labelRect = label.getBoundingClientRect()
    setIndicator({
      x: labelRect.left - navRect.left + nav.scrollLeft,
      width: labelRect.width,
    })
  }, [selectedIndex])

  useLayoutEffect(() => {
    measure()
  }, [measure])

  useLayoutEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  return (
    <div
      className='relative flex w-full items-center overflow-x-auto border-b'
      ref={navRef}
    >
      {tabs.map((tab, index) => {
        const active = index === selectedIndex
        return (
          <button
            className='flex h-12 cursor-pointer items-center bg-transparent pr-8 text-sm select-none'
            key={tab.value}
            onClick={() => onChange(tab.value)}
            type='button'
          >
            <span
              className={cn(
                'block transition-colors',
                active
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground/80',
              )}
              ref={(element) => {
                labelRefs.current[index] = element
              }}
            >
              {tab.label}
            </span>
          </button>
        )
      })}
      <motion.div
        animate={{ x: indicator.x, width: indicator.width }}
        className='bg-foreground absolute bottom-0 left-0 h-0.5'
        initial={false}
        transition={reduceMotion ? { duration: 0 } : transition}
      />
    </div>
  )
}
