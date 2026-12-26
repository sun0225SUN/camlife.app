'use client'

import { useEffect, useMemo, useState } from 'react'

export function useImageDisplaySize(image: { width: number; height: number }) {
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const updateWindowSize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight })
    }
    updateWindowSize()
    window.addEventListener('resize', updateWindowSize)
    return () => window.removeEventListener('resize', updateWindowSize)
  }, [])

  const displaySize = useMemo(() => {
    const viewportWidth = windowSize.width || 1920
    const viewportHeight = windowSize.height || 1080
    const maxHeight = viewportHeight * 0.8
    let horizontalPadding = 0
    if (viewportWidth >= 1280) horizontalPadding = 384
    else if (viewportWidth >= 768) horizontalPadding = 96
    const maxWidth = viewportWidth - horizontalPadding
    const aspectRatio = image.width / image.height
    let width = image.width
    let height = image.height
    if (height > maxHeight) {
      height = maxHeight
      width = height * aspectRatio
    }
    if (width > maxWidth) {
      width = maxWidth
      height = width / aspectRatio
    }
    return { width, height }
  }, [image.height, image.width, windowSize])

  return displaySize
}
