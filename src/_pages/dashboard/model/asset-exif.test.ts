import { describe, expect, it } from 'vitest'
import {
  formatAperture,
  formatCamera,
  formatDateTime,
  formatDimensions,
  formatFileSize,
  formatFocalLength,
  formatGps,
  formatIso,
  formatShutter,
  resolveFileType,
} from './asset-exif'

describe('asset-exif formatting helpers', () => {
  it('formats camera make and model without duplicating make', () => {
    expect(formatCamera('NIKON CORPORATION', 'NIKON Z fc')).toBe('NIKON Z fc')
    expect(formatCamera('SONY', 'ILCE-7M4')).toBe('SONY ILCE-7M4')
    expect(formatCamera(undefined, 'X100VI')).toBe('X100VI')
  })

  it('formats exposure parameters cleanly', () => {
    expect(formatFocalLength('28 mm')).toBe('28 mm')
    expect(formatAperture('f/2.8')).toBe('f/2.8')
    expect(formatShutter('1/250')).toBe('1/250s')
    expect(formatShutter('0.004')).toBe('1/250s')
    expect(formatIso('400')).toBe('ISO 400')
    expect(formatDateTime('2026:12:12 20:15:00')).toBe('2026-12-12 20:15')
    expect(formatGps(25.6065, 100.2676)).toBe('25.6065°N, 100.2676°E')
  })

  it('formats file size, dimensions, and file type', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
    expect(formatFileSize(6.6 * 1024 * 1024)).toBe('6.6 MB')
    expect(formatDimensions(3712, 5568)).toBe('3712 × 5568')
    expect(formatDimensions(0, 0)).toBe('—')
    expect(resolveFileType('DSC_0018.jpeg')).toBe('JPG')
    expect(resolveFileType('shot.png')).toBe('PNG')
  })
})
