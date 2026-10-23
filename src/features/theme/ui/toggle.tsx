'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import type { ComponentPropsWithoutRef } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '@/shared/lib/cn'
import './view-transition.css'

interface ThemeToggleProps extends ComponentPropsWithoutRef<'button'> {
  iconClassName?: string
  strokeWidth?: number
}

export function ThemeToggle({
  strokeWidth = 2,
  className,
  iconClassName,
  onClick,
  ...props
}: ThemeToggleProps) {
  const { setTheme, resolvedTheme } = useTheme()

  const toggleTheme = (
    event: Parameters<NonNullable<ThemeToggleProps['onClick']>>[0],
  ) => {
    onClick?.(event)
    const newTheme = resolvedTheme === 'light' ? 'dark' : 'light'

    if (
      !document.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTheme(newTheme)
      return
    }

    document.startViewTransition(() => {
      flushSync(() => setTheme(newTheme))
    })
  }

  return (
    <button
      type='button'
      aria-label='Toggle theme'
      {...props}
      onClick={toggleTheme}
      className={cn('cursor-pointer', className)}
    >
      <Sun
        className={cn('size-6 dark:hidden', iconClassName)}
        strokeWidth={strokeWidth}
      />
      <Moon
        className={cn('hidden size-6 dark:block', iconClassName)}
        strokeWidth={strokeWidth}
      />
    </button>
  )
}
