import { describe, expect, it } from 'vitest'
import { findRoute } from '../RegionalNetworkMap'

describe('findRoute', () => {
  it('links the added Jordanian towns to Amman', () => {
    for (const town of ['Irbid', "Ma'an", 'Jerash', 'Madaba', 'Karak'])
      expect(findRoute('Amman', town).length, town).toBeGreaterThan(0)
  })

  it('works from an origin other than Amman', () => {
    expect(findRoute('Irbid', 'Aqaba').length).toBeGreaterThan(1)
  })

  it('returns no legs for the same city or the island city', () => {
    expect(findRoute('Amman', 'Amman')).toEqual([])
    expect(findRoute('Amman', 'Nicosia')).toEqual([])
  })
})
