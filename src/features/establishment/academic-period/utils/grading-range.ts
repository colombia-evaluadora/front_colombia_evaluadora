export interface GradingRange {
  min: number
  max: number
}

export const DEFAULT_GRADING_RANGE: GradingRange = { min: 0, max: 100 }

const FORMAT_MAX_BY_NAME: Record<string, number> = {
  "DE CERO A CINCO": 5,
  "DE CERO A DIEZ": 10,
  "DE CERO A CIEN": 100,
}

export function parseGradingRange(gradingFormat?: string): GradingRange {
  if (!gradingFormat) return DEFAULT_GRADING_RANGE
  const match = gradingFormat.match(/(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/)
  if (match) {
    const min = Number(match[1])
    const max = Number(match[2])
    if (!Number.isNaN(min) && !Number.isNaN(max) && min <= max) {
      return { min, max }
    }
  }
  const maxFromName = FORMAT_MAX_BY_NAME[gradingFormat.toUpperCase()]
  if (maxFromName != null) {
    return { min: 0, max: maxFromName }
  }
  return DEFAULT_GRADING_RANGE
}
