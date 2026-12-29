import type { Payload } from 'payload'

export type Contact = { name: string | null; phone: string | null; verified: boolean }

/** One query for every user whose badge/contact details a response needs (trusted read, caller decides who may see it). */
export async function contactsFor(payload: Payload, ids: unknown[]): Promise<Map<number, Contact>> {
  const unique = [...new Set(ids.map(Number).filter(Number.isFinite))]
  const map = new Map<number, Contact>()
  if (!unique.length) return map
  const { docs } = await payload.find({
    collection: 'users',
    overrideAccess: true,
    depth: 0,
    limit: unique.length,
    pagination: false,
    where: { id: { in: unique } },
  })
  for (const doc of docs) {
    const u = doc as {
      id: number
      fullName?: string | null
      phone?: string | null
      driverVerified?: boolean | null
    }
    map.set(Number(u.id), {
      name: u.fullName ?? null,
      phone: u.phone ?? null,
      verified: Boolean(u.driverVerified),
    })
  }
  return map
}
