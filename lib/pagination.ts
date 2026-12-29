import type { Where } from 'payload'

type DateField = 'createdAt' | 'departureAt'
type SortOrder = 'asc' | 'desc'

const DATE_CURSOR_PATTERN = /^(.+)\|(\d+)$/

export function makeDateCursor(timestamp: string, id: number | string): string {
  return `${timestamp}|${id}`
}

export function dateCursorWhere(
  field: DateField,
  cursor: string | null,
  order: SortOrder,
): Where | null {
  const match = cursor?.match(DATE_CURSOR_PATTERN)
  if (!match) return null

  const [, timestamp, rawId] = match
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || !Number.isFinite(Date.parse(timestamp))) return null

  const comparison = order === 'asc' ? 'greater_than' : 'less_than'
  const tieComparison = order === 'asc' ? 'greater_than' : 'less_than'
  const timestampFilter = { [comparison]: timestamp }
  const tieIdFilter = { [tieComparison]: id }

  return {
    or: [
      { [field]: timestampFilter },
      { and: [{ [field]: { equals: timestamp } }, { id: tieIdFilter }] },
    ],
  } as Where
}
