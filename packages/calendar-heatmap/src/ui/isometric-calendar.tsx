'use client'

import { type ReactElement, useEffect, useId, useState } from 'react'
import {
  BLOCK_WIDTH,
  bitmapPath,
  blockBitmap,
  blockFaceColors,
} from '../model/blocks'
import type { CalendarCell } from '../model/calendar'
import {
  barGrow,
  barHeight,
  barLocalPoints,
  barOrigin,
  boundsOf,
  type FaceName,
  faceColor,
  isometricThemes,
  levelIndex,
  PANEL,
  PANEL_Y,
  rainbowDelay,
  rainbowKeyframes,
  sideLength,
} from '../model/isometric'
import type {
  Activity,
  CalendarHeatmapProps,
  IsometricThemeName,
} from '../types'

const TOP_TRANSFORM = 'skewY(-30) skewX(40.89) scale(1 1.15)'
const LEFT_TRANSFORM = 'skewY(30) scale(1 1.15)'
const RIGHT_TRANSFORM = `translate(${PANEL} ${PANEL_Y}) skewY(-30) scale(1 1.15)`

export function IsometricCalendar({
  weeks,
  themeName,
  minLevel,
  maxLevel,
  loading,
  monthLabels,
  showMonthLabels,
  dateLabel,
  countLabel,
  tooltip,
  renderBlock,
}: {
  weeks: CalendarCell[][]
  themeName: IsometricThemeName
  minLevel: number
  maxLevel: number
  loading: boolean
  monthLabels: readonly string[]
  showMonthLabels: boolean
  dateLabel: (date: string) => string
  countLabel: (count: number) => string
  tooltip?: (activity: Activity) => string
  renderBlock?: CalendarHeatmapProps['renderBlock']
}) {
  const reducedMotion = useReducedMotion()
  const theme = isometricThemes[themeName]
  const patternPrefix = `blocks-${useId().replace(/:/g, '')}`
  const blocks = themeName === 'blocks'
  const cells = weeks.flatMap((week, column) =>
    week.map((cell, row) => ({ ...cell, column, row })),
  )
  const visible = cells.filter((cell) => cell.inRange)
  const bars = visible
    .map((cell) => {
      const count = loading ? 0 : Math.max(0, cell.count)
      const height = barHeight(count)
      const origin = barOrigin(cell.column, cell.row, height)
      const local = barLocalPoints(height)
      const world = (['top', 'left', 'right'] as const).flatMap((name) =>
        local[name].map((point) => ({
          x: origin.x + point.x,
          y: origin.y + point.y,
        })),
      )
      return { cell, count, height, origin, world }
    })
    .sort(
      (left, right) =>
        left.cell.column * 7 +
        left.cell.row -
        (right.cell.column * 7 + right.cell.row),
    )
  const placed = bars.flatMap((bar) => bar.world)
  const chart = boundsOf(
    placed.length > 0
      ? placed
      : [
          { x: 0, y: 0 },
          { x: PANEL, y: PANEL },
        ],
  )
  const padTop = showMonthLabels ? 28 : 12
  const view = {
    x: chart.x - 16,
    y: chart.y - padTop,
    width: chart.width + 32,
    height: chart.height + padTop + 16,
  }
  const months = new Map<number, { x: number; y: number; label: string }>()
  if (showMonthLabels) {
    for (const bar of bars) {
      if (!bar.cell.date.endsWith('-01')) continue
      const month = Number(bar.cell.date.slice(5, 7)) - 1
      if (months.has(month)) continue
      months.set(month, {
        x: bar.origin.x + 4,
        y: bar.origin.y - 6,
        label: monthLabels[month] ?? '',
      })
    }
  }

  return (
    <div
      className='calendar-heatmap__isometric'
      style={{
        aspectRatio: `${view.width} / ${view.height}`,
        background: theme.background,
      }}
    >
      {themeName === 'rainbow' ? <style>{rainbowKeyframes()}</style> : null}
      <svg
        aria-hidden='true'
        className='calendar-heatmap__iso-svg'
        key={
          reducedMotion
            ? 'still'
            : `${themeName}:${bars.map((bar) => `${bar.cell.date}:${bar.count}`).join(',')}`
        }
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
      >
        {blocks ? <BlockPatterns prefix={patternPrefix} /> : null}
        {bars.map((bar) => {
          const level = levelIndex(bar.cell.level, minLevel, maxLevel)
          const panelWidth = blocks ? BLOCK_WIDTH : PANEL
          const side = sideLength(bar.height, panelWidth)
          const grow = !reducedMotion && level > 0
          const motion = grow
            ? barGrow(bar.origin, bar.height, panelWidth)
            : null
          return (
            <g
              key={bar.cell.date}
              transform={`translate(${bar.origin.x} ${bar.origin.y})`}
            >
              {motion ? (
                <animateTransform
                  attributeName='transform'
                  dur='3s'
                  repeatCount='1'
                  type='translate'
                  values={motion.translate}
                />
              ) : null}
              {(['top', 'left', 'right'] as const).map((face) => (
                <BarFace
                  face={face}
                  fill={
                    blocks
                      ? `url(#${patternPrefix}-${level}-${face})`
                      : faceColor(
                          themeName,
                          level,
                          face,
                          bar.cell.date,
                          bar.cell.column,
                        )
                  }
                  growSide={face === 'top' ? undefined : motion?.side}
                  height={face === 'top' ? panelWidth : side}
                  key={face}
                  level={level}
                  motion={
                    themeName === 'rainbow' && !reducedMotion && level > 0
                  }
                  transform={
                    blocks
                      ? blockTransform(face)
                      : face === 'top'
                        ? TOP_TRANSFORM
                        : face === 'left'
                          ? LEFT_TRANSFORM
                          : RIGHT_TRANSFORM
                  }
                  week={bar.cell.column}
                  width={panelWidth}
                />
              ))}
            </g>
          )
        })}
        {[...months.entries()].map(([month, label]) => (
          <text
            fill={theme.foreground}
            fontSize='13'
            key={month}
            x={label.x}
            y={label.y}
          >
            {label.label}
          </text>
        ))}
      </svg>
      <div className='calendar-heatmap__isometric-stage'>
        {bars.map((bar) => {
          const activity: Activity = {
            date: bar.cell.date,
            count: bar.cell.count,
            level: bar.cell.level,
          }
          const text = loading
            ? undefined
            : (tooltip?.(activity) ??
              `${dateLabel(bar.cell.date)} · ${countLabel(bar.cell.count)}`)
          const box = boundsOf(bar.world)
          const button = (
            <button
              aria-label={text}
              className='calendar-heatmap__bar'
              disabled={loading || undefined}
              style={{
                left: `${((box.x - view.x) / view.width) * 100}%`,
                top: `${((box.y - view.y) / view.height) * 100}%`,
                width: `${(box.width / view.width) * 100}%`,
                height: `${(box.height / view.height) * 100}%`,
                zIndex: bar.cell.column * 7 + bar.cell.row,
              }}
              title={text}
              type='button'
            />
          )
          const rendered =
            renderBlock && !loading
              ? renderBlock(
                  button as ReactElement<Record<string, unknown>>,
                  activity,
                )
              : button
          return (
            <div className='contents' key={bar.cell.date}>
              {rendered}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const BLOCK_SCALE = `scale(${(PANEL / BLOCK_WIDTH).toFixed(2)} ${(Math.hypot(PANEL, PANEL_Y) / BLOCK_WIDTH).toFixed(2)})`

function blockTransform(face: FaceName) {
  if (face === 'top') return `skewY(-30) skewX(40.89) ${BLOCK_SCALE}`
  if (face === 'left') return `skewY(30) ${BLOCK_SCALE}`
  return `translate(${PANEL} ${PANEL_Y}) skewY(-30) ${BLOCK_SCALE}`
}

function BlockPatterns({ prefix }: { prefix: string }) {
  const faces: FaceName[] = ['top', 'left', 'right']
  return (
    <defs>
      {[0, 1, 2, 3, 4].flatMap((level) =>
        faces.map((face) => {
          const colors = blockFaceColors(level, face)
          const bitmap = blockBitmap(face)
          const id = `${prefix}-${level}-${face}`
          return (
            <pattern
              height={bitmap.length}
              id={id}
              key={id}
              patternUnits='userSpaceOnUse'
              width={BLOCK_WIDTH}
              x={0}
              y={0}
            >
              <rect
                fill={colors.background}
                height={bitmap.length}
                width={BLOCK_WIDTH}
                x={0}
                y={0}
              />
              <path d={bitmapPath(bitmap)} fill={colors.foreground} />
            </pattern>
          )
        }),
      )}
    </defs>
  )
}

function BarFace({
  face,
  fill,
  growSide,
  height,
  level,
  motion,
  transform,
  week,
  width,
}: {
  face: FaceName
  fill: string
  growSide?: string
  height: number
  level: number
  motion: boolean
  transform: string
  week: number
  width: number
}) {
  return (
    <rect
      fill={fill}
      height={height}
      stroke='none'
      transform={transform}
      width={width}
      x={0}
      y={0}
      style={
        motion
          ? {
              animation: `calendar-iso-rainbow-l${level}-${face} 10s linear infinite`,
              animationDelay: `${rainbowDelay(week, -7, '10s')}s`,
            }
          : undefined
      }
    >
      {growSide ? (
        <animate
          attributeName='height'
          dur='3s'
          repeatCount='1'
          values={growSide}
        />
      ) : null}
    </rect>
  )
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}
