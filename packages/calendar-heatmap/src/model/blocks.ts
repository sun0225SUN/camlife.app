import type { FaceName } from './isometric'
import { darker } from './isometric'

/** Stud pattern from github-profile-3d-contrib GitBlock, 32 bits wide. */
export const BLOCK_STUDS = [
  0x00000000, 0x00000000, 0x01c001c0, 0x06300630, 0x0a080a08, 0x12081208,
  0x11041104, 0x11841184, 0x12c412c4, 0x0d780d78, 0x0aa80aa8, 0x07500750,
  0x01e001e0, 0x00000000, 0x00000000, 0x00000000,
] as const

const BLOCK_SIDE = [
  0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000,
  0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000,
  0x00000000, 0x00000000, 0x00000000, 0xaaaaaaaa,
] as const

export const BLOCK_WIDTH = 32

export const BLOCK_COLORS = [
  { background: '#f8f8f8', foreground: '#aaaaaa' },
  { background: 'hsl(125, 52%, 50%)', foreground: 'hsl(125, 52%, 10%)' },
  { background: 'hsl(242, 100%, 65%)', foreground: 'hsl(242, 100%, 16%)' },
  { background: 'hsl(48, 100%, 50%)', foreground: 'hsl(48, 100%, 15%)' },
  { background: 'hsl(350, 100%, 50%)', foreground: 'hsl(350, 100%, 15%)' },
] as const

const shade: Record<FaceName, number> = { top: 0, left: 0.5, right: 1 }

export function blockFaceColors(level: number, face: FaceName) {
  const colors = BLOCK_COLORS[level] ?? BLOCK_COLORS[0]
  const amount = shade[face]
  return {
    background: darker(colors.background, amount),
    foreground: darker(colors.foreground, amount),
  }
}

export function blockBitmap(face: FaceName) {
  return face === 'top' ? BLOCK_STUDS : BLOCK_SIDE
}

export function bitmapPath(bitmap: readonly number[], width = BLOCK_WIDTH) {
  const commands: string[] = []
  bitmap.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      if ((row & (1 << (width - 1 - x))) !== 0) {
        commands.push(`M${x} ${y}h1v1h-1z`)
      }
    }
  })
  return commands.join('')
}
