import type { Payload } from 'payload'

// Best-effort notification writer used by the Wasel API routes after a
// durable event lands (booking created, courier assigned, wallet credited).
// Failures never fail the parent operation.
export async function notifyUser(
  payload: Payload,
  userId: unknown,
  n: {
    title: string
    body: string
    icon: string
    kind: 'ride' | 'package' | 'bus' | 'wallet' | 'system'
    titleAr?: string
    bodyAr?: string
  },
): Promise<void> {
  await payload.create({
    collection: 'notifications',
    overrideAccess: true, // system write: users cannot create notifications
    depth: 0,
    data: {
      owner: userId as number,
      title: n.title.slice(0, 120),
      body: n.body.slice(0, 300),
      titleAr: n.titleAr ? n.titleAr.slice(0, 120) : undefined,
      bodyAr: n.bodyAr ? n.bodyAr.slice(0, 300) : undefined,
      icon: n.icon.slice(0, 8),
      kind: n.kind,
      read: false,
    },
  })
}
