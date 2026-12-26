export function formatExifDateTime(dateTime: string): Date | null {
  if (!dateTime) return null
  if (/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/.test(dateTime)) {
    const formatted = dateTime.replace(
      /^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})$/,
      '$1-$2-$3T$4',
    )
    const parsed = new Date(formatted)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  const parsed = new Date(dateTime)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatExposureTime(exposureTime: number): string {
  if (!exposureTime || exposureTime <= 0) return 'unknown'
  if (exposureTime < 1) return `1/${Math.round(1 / exposureTime)}s`
  if (exposureTime === 1) return '1s'
  return `${exposureTime.toFixed(1)}s`
}

function formatCoordinate(value: number, positive: string, negative: string) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'N/A'
  const absolute = Math.abs(value)
  const degrees = Math.floor(absolute)
  const minutes = Math.floor((absolute - degrees) * 60)
  const seconds = ((absolute - degrees) * 60 - minutes) * 60
  const direction = value >= 0 ? positive : negative
  return `${degrees}°${minutes}'${seconds.toFixed(1)}"${direction}`
}

export function formatLatitude(latitude: number) {
  return formatCoordinate(latitude, 'N', 'S')
}

export function formatLongitude(longitude: number) {
  return formatCoordinate(longitude, 'E', 'W')
}
