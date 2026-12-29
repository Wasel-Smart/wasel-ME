import { appAuth, getWaselPayload } from '@/lib/app-auth'
import { handleAuthAction } from '@/lib/auth-actions'
import { contactsFor } from '@/lib/contacts'
import { isValidId } from '@/lib/validation'
import { logRouteError } from '@/lib/log'
import { notifyUser } from '@/lib/notify'
import { dateCursorWhere, makeDateCursor } from '@/lib/pagination'
import type { Where } from 'payload'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

// ── GET /api/wasel/package ─────────────────────────────────────────────────
// Returns { packages, nextCursor, myBookings, account }
// Query params (all optional):
//   from=<city>    filter by fromCity (case-insensitive contains)
//   to=<city>      filter by toCity (case-insensitive contains)
//   cursor=<createdAt|id>    return packages after the previous page (pagination)
// packages: active packages available for courier pickup
// myBookings: package-bookings where the user is courier OR sender. A live booking carries the other
//   party's contact details, and the courier also gets the recipient's phone to arrange the hand-over.
const PKG_PAGE_SIZE = 20

export async function GET(request: Request) {
  try {
    const [payload, user] = await Promise.all([getWaselPayload(), appAuth.currentUser()])
    const { searchParams } = new URL(request.url)
    const fromFilter = searchParams.get('from')?.trim() ?? ''
    const toFilter = searchParams.get('to')?.trim() ?? ''
    const cursor = searchParams.get('cursor')

    const whereClause: Where[] = [{ status: { equals: 'listed' } }, { active: { equals: true } }]
    if (fromFilter) whereClause.push({ fromCity: { like: fromFilter } })
    if (toFilter) whereClause.push({ toCity: { like: toFilter } })
    const cursorFilter = dateCursorWhere('createdAt', cursor, 'desc')
    if (cursorFilter) whereClause.push(cursorFilter)

    const { docs } = await payload.find({
      collection: 'packages',
      overrideAccess: true,
      depth: 0,
      where: { and: whereClause },
      sort: ['-createdAt', '-id'],
      limit: PKG_PAGE_SIZE,
    })
    const lastPackage = docs[docs.length - 1]
    const nextCursor =
      docs.length === PKG_PAGE_SIZE
        ? makeDateCursor(String(lastPackage.createdAt), lastPackage.id)
        : null

    let myBookings: unknown[] = []
    if (user) {
      const bookingDocs = (
        await payload.find({
          collection: 'package-bookings',
          overrideAccess: false,
          user,
          depth: 0,
          sort: '-createdAt',
          limit: 100,
        })
      ).docs
      const live = bookingDocs.filter((b) => b.status === 'accepted')
      const pkgDocs = live.length
        ? (
            await payload.find({
              collection: 'packages',
              overrideAccess: true,
              depth: 0,
              limit: live.length,
              pagination: false,
              where: { id: { in: live.map((b) => Number(b.package)) } },
            })
          ).docs
        : []
      const pkgById = new Map(pkgDocs.map((p) => [Number(p.id), p]))
      const contacts = await contactsFor(
        payload,
        live.flatMap((b) => [b.courier, b.sender]),
      )
      const me = String(user.id)
      myBookings = bookingDocs.map(({ id, package: pkg, snapshot, status, courier, sender }) => {
        const isCourier = String(courier) === me
        const other =
          status === 'accepted' ? contacts.get(Number(isCourier ? sender : courier)) : undefined
        const pkgDoc = pkgById.get(Number(pkg))
        const handOver =
          isCourier && pkgDoc && (pkgDoc.status === 'accepted' || pkgDoc.status === 'in_transit')
        return {
          id,
          package: pkg,
          snapshot,
          status,
          role: isCourier ? 'courier' : 'sender',
          counterpart: other ? { name: other.name, phone: other.phone } : null,
          recipientPhone: handOver ? pkgDoc.recipientPhone : null,
        }
      })
    }

    const publicPackages = docs.map(
      ({ id, fromCity, toCity, weightKg, contents, status, sender }) => ({
        id,
        fromCity,
        toCity,
        weightKg,
        // Parcel contents are only shown to signed-in users, not to anonymous visitors.
        contents: user ? contents : null,
        status,
        mine: user ? String(sender) === String(user.id) : false,
      }),
    )
    return json({ packages: publicPackages, nextCursor, myBookings, account: user?.email ?? null })
  } catch (err) {
    logRouteError('wasel/package', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}

// ── POST /api/wasel/package ────────────────────────────────────────────────
// Account actions are handled by lib/auth-actions.
// action: "send"    — post a new package send request
// action: "courier" — accept a package as courier
// action: "release" — the courier hands an accepted package back (it is re-listed)
// action: "cancel"  — the sender cancels (any courier booking is closed too)
// action: "status"  — in_transit (courier) / delivered (courier or sender)
export async function POST(request: Request) {
  if (
    request.headers.get('x-wasel-request') !== '1' ||
    !request.headers.get('content-type')?.startsWith('application/json')
  )
    return json({ error: 'invalid' }, 400)

  const text = await request.text()
  if (text.length > 4096) return json({ error: 'invalid' }, 400)
  let body: Record<string, unknown>
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return json({ error: 'invalid' }, 400)
    body = parsed
  } catch {
    return json({ error: 'invalid' }, 400)
  }

  const auth = await handleAuthAction(request, body, 'wasel/package')
  if (auth) return auth

  // ── Send a package ──────────────────────────────────────────────────────
  if (body.action === 'send') {
    const { fromCity, toCity, weightKg, recipientName, recipientPhone, contents } = body
    if (
      typeof fromCity !== 'string' ||
      fromCity.length < 2 ||
      fromCity.length > 80 ||
      typeof toCity !== 'string' ||
      toCity.length < 2 ||
      toCity.length > 80 ||
      typeof weightKg !== 'number' ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0 ||
      weightKg > 100 ||
      typeof recipientName !== 'string' ||
      recipientName.length < 2 ||
      recipientName.length > 120 ||
      typeof recipientPhone !== 'string' ||
      recipientPhone.length < 7 ||
      recipientPhone.length > 30 ||
      typeof contents !== 'string' ||
      contents.length < 2 ||
      contents.length > 200
    )
      return json({ error: 'invalid' }, 400)

    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)

    try {
      const payload = await getWaselPayload()
      const pkg = await payload.create({
        collection: 'packages',
        overrideAccess: false,
        context: { waselPkgPost: true },
        user,
        depth: 0,
        data: {
          fromCity: String(fromCity).trim(),
          toCity: String(toCity).trim(),
          weightKg,
          recipientName: String(recipientName).trim(),
          recipientPhone: String(recipientPhone).trim(),
          contents: String(contents).trim(),
          active: true,
          status: 'listed',
        },
      })
      await notifyUser(payload, user.id, {
        title: 'Package listed',
        body: `Your package to ${String(toCity).trim()} is live and awaiting a courier.`,
        titleAr: 'تم إدراج الطرد',
        bodyAr: `طردك إلى ${String(toCity).trim()} معروض بانتظار مرسل.`,
        icon: '📦',
        kind: 'package',
      }).catch(() => {})
      return json({ id: pkg.id }, 201)
    } catch (err) {
      logRouteError('wasel/package', body?.action, err)
      return json({ error: 'unavailable' }, 503)
    }
  }

  // ── Cancel a package (sender, before or after courier acceptance) ────────
  if (body.action === 'cancel') {
    if (!isValidId(body.packageId)) return json({ error: 'invalid' }, 400)
    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)
    try {
      const payload = await getWaselPayload()
      const pkg = await payload.findByID({
        collection: 'packages',
        id: Number(body.packageId),
        overrideAccess: true,
        depth: 0,
      })
      if (String(pkg.sender) !== String(user.id)) return json({ error: 'invalid' }, 403)
      // 'cancelled' is included so a retry can finish closing a courier booking after a partial failure.
      if (pkg.status === 'listed' || pkg.status === 'accepted' || pkg.status === 'cancelled') {
        await payload.update({
          collection: 'packages',
          id: pkg.id,
          overrideAccess: true,
          depth: 0,
          data: { status: 'cancelled', active: false },
        })
        const bookings = await payload.find({
          collection: 'package-bookings',
          overrideAccess: true,
          depth: 0,
          limit: 5,
          where: { and: [{ package: { equals: pkg.id } }, { status: { equals: 'accepted' } }] },
        })
        await Promise.all(
          bookings.docs.map(async (b) => {
            // Close the courier booking too, so it stops showing as an open job.
            await payload.update({
              collection: 'package-bookings',
              id: b.id,
              overrideAccess: true,
              depth: 0,
              data: { status: 'cancelled', bookingKey: `${pkg.id}:closed:${b.id}` },
            })
            await notifyUser(payload, b.courier, {
              title: 'Package cancelled',
              body: `The sender cancelled the package to ${pkg.toCity}. No action is needed.`,
              titleAr: 'تم إلغاء الطرد',
              bodyAr: `ألغى المرسل الطرد المتجه إلى ${pkg.toCity}. لا إجراء مطلوب.`,
              icon: '📦',
              kind: 'package',
            }).catch(() => {})
          }),
        )
        if (pkg.status !== 'cancelled')
          await notifyUser(payload, user.id, {
            title: 'Package cancelled',
            body: `Your package to ${pkg.toCity} was cancelled and is no longer listed.`,
            titleAr: 'تم إلغاء الطرد',
            bodyAr: `أُلغي طردك إلى ${pkg.toCity} ولم يعد معروضاً.`,
            icon: '📦',
            kind: 'package',
          }).catch(() => {})
      }
      return json({ ok: true })
    } catch (err) {
      logRouteError('wasel/package', body?.action, err)
      return json({ error: 'unavailable' }, 503)
    }
  }

  // ── Courier hands an accepted package back ──────────────────────────────
  if (body.action === 'release') {
    if (!isValidId(body.packageId)) return json({ error: 'invalid' }, 400)
    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)
    try {
      const payload = await getWaselPayload()
      const pkg = await payload.findByID({
        collection: 'packages',
        id: Number(body.packageId),
        overrideAccess: true,
        depth: 0,
      })
      const booking = (
        await payload.find({
          collection: 'package-bookings',
          overrideAccess: true,
          depth: 0,
          limit: 1,
          where: {
            and: [
              { package: { equals: pkg.id } },
              { status: { equals: 'accepted' } },
              { courier: { equals: Number(user.id) } },
            ],
          },
        })
      ).docs[0]
      if (!booking) return json({ error: 'invalid' }, 403)
      // Only before pick-up: once in transit the courier holds the parcel and must finish or contact the sender.
      if (pkg.status !== 'accepted' && pkg.status !== 'listed')
        return json({ error: 'invalid' }, 409)
      // Re-list first: if closing the booking then fails, the courier still holds it and can retry.
      await payload.update({
        collection: 'packages',
        id: pkg.id,
        overrideAccess: true,
        depth: 0,
        data: { status: 'listed' },
      })
      // Rewriting the unique key frees the package for the next courier.
      await payload.update({
        collection: 'package-bookings',
        id: booking.id,
        overrideAccess: true,
        depth: 0,
        data: { status: 'cancelled', bookingKey: `${pkg.id}:released:${booking.id}` },
      })
      await notifyUser(payload, pkg.sender, {
        title: 'Courier withdrew',
        body: `The courier released your package to ${pkg.toCity}. It is listed again for other couriers.`,
        titleAr: 'انسحب المرسل',
        bodyAr: `تخلّى المرسل عن طردك إلى ${pkg.toCity}. عاد معروضاً لمرسلين آخرين.`,
        icon: '📦',
        kind: 'package',
      }).catch(() => {})
      return json({ ok: true })
    } catch (err) {
      logRouteError('wasel/package', body?.action, err)
      return json({ error: 'unavailable' }, 503)
    }
  }

  // ── Advance delivery status (courier or sender receipt) ──────────────────
  if (body.action === 'status') {
    const nextStatus = body.status
    if (!isValidId(body.packageId) || (nextStatus !== 'in_transit' && nextStatus !== 'delivered'))
      return json({ error: 'invalid' }, 400)
    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)
    try {
      const payload = await getWaselPayload()
      const pkg = await payload.findByID({
        collection: 'packages',
        id: Number(body.packageId),
        overrideAccess: true,
        depth: 0,
      })
      const bookings = await payload.find({
        collection: 'package-bookings',
        overrideAccess: true,
        depth: 0,
        limit: 5,
        where: { and: [{ package: { equals: pkg.id } }, { status: { equals: 'accepted' } }] },
      })
      const booking = bookings.docs[0]
      const isSender = String(pkg.sender) === String(user.id)
      const isCourier = booking ? String(booking.courier) === String(user.id) : false
      if (!isSender && !isCourier) return json({ error: 'invalid' }, 403)
      if (nextStatus === 'in_transit' && !isCourier) return json({ error: 'courierOnly' }, 403)
      if (
        nextStatus === 'in_transit'
          ? pkg.status !== 'accepted'
          : pkg.status !== 'accepted' && pkg.status !== 'in_transit'
      )
        return json({ ok: true })
      await payload.update({
        collection: 'packages',
        id: pkg.id,
        overrideAccess: true,
        depth: 0,
        data: { status: nextStatus },
      })
      if (booking?.courier && isCourier)
        await notifyUser(payload, pkg.sender, {
          title: nextStatus === 'delivered' ? 'Package delivered' : 'Package in transit',
          body:
            nextStatus === 'delivered'
              ? `Your package to ${pkg.toCity} was delivered.`
              : `Your package to ${pkg.toCity} is on its way.`,
          titleAr: nextStatus === 'delivered' ? 'تم تسليم الطرد' : 'الطرد في الطريق',
          bodyAr:
            nextStatus === 'delivered'
              ? `تم تسليم طردك إلى ${pkg.toCity}.`
              : `طردك إلى ${pkg.toCity} في الطريق الآن.`,
          icon: '📦',
          kind: 'package',
        }).catch(() => {})
      if (booking?.courier && !isCourier)
        await notifyUser(payload, booking.courier, {
          title: 'Delivery confirmed by sender',
          body: `The sender confirmed receipt of the package to ${pkg.toCity}.`,
          titleAr: 'تأكيد الاستلام',
          bodyAr: `أكّد المرسل استلام الطرد إلى ${pkg.toCity}.`,
          icon: '📦',
          kind: 'package',
        }).catch(() => {})
      return json({ ok: true })
    } catch (err) {
      logRouteError('wasel/package', body?.action, err)
      return json({ error: 'unavailable' }, 503)
    }
  }

  // ── Courier accepts a package ───────────────────────────────────────────
  if (body.action !== 'courier' || !isValidId(body.packageId)) {
    return json({ error: 'invalid' }, 400)
  }
  const packageId = Number(body.packageId)

  try {
    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)
    const payload = await getWaselPayload()

    const findExisting = () =>
      payload.find({
        collection: 'package-bookings',
        overrideAccess: false,
        user,
        depth: 0,
        limit: 1,
        where: {
          and: [
            { package: { equals: packageId } },
            { courier: { equals: Number(user.id) } },
            { status: { equals: 'accepted' } },
          ],
        },
      })

    const prior = (await findExisting()).docs[0]
    if (prior) return json({ id: prior.id })

    try {
      const booking = await payload.create({
        collection: 'package-bookings',
        overrideAccess: false,
        context: { waselPkgBook: true },
        user,
        depth: 0,
        data: { package: packageId, status: 'accepted' },
      })
      const pkgDoc = await payload
        .findByID({ collection: 'packages', id: packageId, overrideAccess: true, depth: 0 })
        .catch(() => null)
      if (pkgDoc && pkgDoc.status !== 'cancelled') {
        // The booking is the source of truth; if this status flip fails, roll the booking back instead of
        // leaving a package that looks "listed" while a courier already holds it.
        try {
          await payload.update({
            collection: 'packages',
            id: pkgDoc.id,
            overrideAccess: true,
            depth: 0,
            data: { status: 'accepted' },
          })
        } catch (err) {
          await payload
            .update({
              collection: 'package-bookings',
              id: booking.id,
              overrideAccess: true,
              depth: 0,
              data: { status: 'cancelled', bookingKey: `${pkgDoc.id}:failed:${booking.id}` },
            })
            .catch(() => {})
          throw err
        }
      }
      if (pkgDoc?.sender)
        await notifyUser(payload, pkgDoc.sender, {
          title: 'Courier accepted',
          body: `A courier accepted your package to ${pkgDoc.toCity}. Their contact details are on your package.`,
          titleAr: 'قبول مرسل',
          bodyAr: `قبل مرسلٌ توصيل طردك إلى ${pkgDoc.toCity}. تجد بيانات التواصل معه في طردك.`,
          icon: '📦',
          kind: 'package',
        }).catch(() => {})
      await notifyUser(payload, user.id, {
        title: 'Courier assignment confirmed',
        body: `You are now the courier for a package to ${pkgDoc?.toCity ?? 'its destination'}.`,
        titleAr: 'تأكيد مهمة التوصيل',
        bodyAr: `أنت الآن مرسل طردٍ إلى ${pkgDoc?.toCity ?? 'وجهته'}.`,
        icon: '📦',
        kind: 'package',
      }).catch(() => {})
      return json({ id: booking.id }, 201)
    } catch (err: unknown) {
      const dup = (await findExisting()).docs[0]
      if (dup) return json({ id: dup.id })
      // Surface domain errors (e.g. "cannot courier your own package")
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('own package')) return json({ error: 'ownPackage' }, 400)
      logRouteError('wasel/package', 'courier', err)
      return json({ error: 'packageTaken' }, 409)
    }
  } catch (err) {
    logRouteError('wasel/package', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}
