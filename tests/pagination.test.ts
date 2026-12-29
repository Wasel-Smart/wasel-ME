import { describe, expect, it } from 'vitest'
import { dateCursorWhere, makeDateCursor } from '@/lib/pagination'

describe('date pagination cursors', () => {
  it('builds a cursor from the sort timestamp and record ID', () => {
    expect(makeDateCursor('2026-12-24T10:00:00.000Z', 42)).toBe('2026-12-24T10:00:00.000Z|42')
  })

  it('uses ascending timestamp and ID comparisons for ride pages', () => {
    expect(dateCursorWhere('departureAt', '2026-12-24T10:00:00.000Z|42', 'asc')).toEqual({
      or: [
        { departureAt: { greater_than: '2026-12-24T10:00:00.000Z' } },
        {
          and: [
            { departureAt: { equals: '2026-12-24T10:00:00.000Z' } },
            { id: { greater_than: 42 } },
          ],
        },
      ],
    })
  })

  it('uses descending timestamp and ID comparisons for package pages', () => {
    expect(dateCursorWhere('createdAt', '2026-12-24T10:00:00.000Z|42', 'desc')).toEqual({
      or: [
        { createdAt: { less_than: '2026-12-24T10:00:00.000Z' } },
        {
          and: [{ createdAt: { equals: '2026-12-24T10:00:00.000Z' } }, { id: { less_than: 42 } }],
        },
      ],
    })
  })

  it('ignores malformed or unsafe cursors', () => {
    expect(dateCursorWhere('departureAt', null, 'asc')).toBeNull()
    expect(dateCursorWhere('createdAt', 'not-a-date|3', 'desc')).toBeNull()
    expect(
      dateCursorWhere('createdAt', '2026-12-24T10:00:00.000Z|9007199254740992', 'desc'),
    ).toBeNull()
  })
})
