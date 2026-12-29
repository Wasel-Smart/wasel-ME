import { getWaselPayload } from '@/lib/app-auth'
import { siteUrl } from '@/lib/email'
import { logRouteError } from '@/lib/log'

// ── GET /api/wasel/auth?action=verify&token=… ──────────────────────────────
// Target of the verification link in the sign-up email (see verifyEmailHtml in lib/email.ts).
// Confirms the address, then sends the browser back to the app with the outcome in the query string:
//   /?verified=1  -> account is active, the app opens the sign-in form
//   /?verified=0  -> the link was invalid or already used
export async function GET(request: Request) {
  const url = new URL(request.url)
  const back = (ok: boolean) => Response.redirect(`${siteUrl()}/?verified=${ok ? '1' : '0'}`, 303)

  if (url.searchParams.get('action') !== 'verify') return new Response('Not found', { status: 404 })

  const token = url.searchParams.get('token') ?? ''
  if (!/^[a-zA-Z0-9]{16,128}$/.test(token)) return back(false)

  try {
    const payload = await getWaselPayload()
    await payload.verifyEmail({ collection: 'users', token })
    return back(true)
  } catch (err) {
    logRouteError('wasel/auth', 'verify', err)
    return back(false)
  }
}
