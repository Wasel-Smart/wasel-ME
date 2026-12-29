import { appAuth, getWaselPayload } from '@/lib/app-auth'
import { handleAuthAction } from '@/lib/auth-actions'
import { isValidId } from '@/lib/validation'
import { logRouteError } from '@/lib/log'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

// ── GET /api/wasel/notifications ──────────────────────────────────────────
// Returns { notifications, unread, account } for the signed-in user.
export async function GET() {
  try {
    const [payload, user] = await Promise.all([getWaselPayload(), appAuth.currentUser()])
    if (!user) return json({ notifications: [], unread: 0, account: null })

    const { docs } = await payload.find({
      collection: 'notifications',
      overrideAccess: false,
      user,
      depth: 0,
      sort: '-createdAt',
      limit: 50,
      where: { owner: { equals: Number(user.id) } },
    })

    const notifications = docs.map(
      ({ id, title, body, titleAr, bodyAr, icon, kind, read, createdAt }) => ({
        id,
        title,
        body,
        titleAr,
        bodyAr,
        icon,
        kind,
        read,
        createdAt,
      }),
    )
    return json({
      notifications,
      unread: notifications.filter((n) => !n.read).length,
      account: user.email,
    })
  } catch (err) {
    logRouteError('wasel/notifications', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}

// ── POST /api/wasel/notifications ──────────────────────────────────────────
// action: "read"    — mark one notification read { id }
// action: "readAll" — mark every own notification read
// action: "signup" / "login" / "logout" — shared auth
export async function POST(request: Request) {
  if (
    request.headers.get('x-wasel-request') !== '1' ||
    !request.headers.get('content-type')?.startsWith('application/json')
  )
    return json({ error: 'invalid' }, 400)

  const text = await request.text()
  if (text.length > 2048) return json({ error: 'invalid' }, 400)
  let body: Record<string, unknown>
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return json({ error: 'invalid' }, 400)
    body = parsed
  } catch {
    return json({ error: 'invalid' }, 400)
  }

  const auth = await handleAuthAction(request, body, 'wasel/notifications')
  if (auth) return auth

  const user = await appAuth.currentUser()
  if (!user) return json({ error: 'signInRequired' }, 401)

  try {
    const payload = await getWaselPayload()

    if (body.action === 'readAll') {
      const { docs } = await payload.find({
        collection: 'notifications',
        overrideAccess: true,
        depth: 0,
        limit: 200,
        where: { owner: { equals: Number(user.id) }, read: { equals: false } },
      })
      await Promise.all(
        docs.map((doc) =>
          payload.update({
            collection: 'notifications',
            id: doc.id,
            overrideAccess: true,
            depth: 0,
            data: { read: true },
          }),
        ),
      )
      return json({ ok: true, marked: docs.length })
    }

    if (body.action !== 'read' || !isValidId(body.id)) {
      return json({ error: 'invalid' }, 400)
    }
    const id = Number(body.id)
    const doc = await payload.findByID({
      collection: 'notifications',
      id,
      overrideAccess: true,
      depth: 0,
    })
    if (String(doc.owner) !== String(user.id)) return json({ error: 'invalid' }, 403)
    if (!doc.read)
      await payload.update({
        collection: 'notifications',
        id,
        overrideAccess: true,
        depth: 0,
        data: { read: true },
      })
    return json({ ok: true })
  } catch (err) {
    logRouteError('wasel/notifications', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}
