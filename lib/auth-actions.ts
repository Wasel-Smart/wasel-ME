import { appAuth, getWaselPayload } from '@/lib/app-auth'
import { enforceAuthRateLimitShared } from '@/lib/rate-limit'
import { isValidEmail, isValidPassword } from '@/lib/validation'
import { logRouteError } from '@/lib/log'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

const AUTH_ACTIONS = new Set(['signup', 'login', 'logout', 'forgot', 'reset'])

/**
 * Single implementation of every account action, shared by all /api/wasel/* routes
 * (they previously each carried a copy). Returns a Response when `body.action` is an
 * auth action, or null so the route can continue with its own actions.
 *
 *  signup  -> creates the account and emails a verification link (403 verifyEmail until verified)
 *  login   -> 403 verifyEmail for unverified accounts
 *  forgot  -> always answers ok (no account enumeration); emails a reset link when the account exists
 *  reset   -> { token, password } sets a new password
 */
export async function handleAuthAction(
  request: Request,
  body: Record<string, unknown>,
  route: string,
): Promise<Response | null> {
  const action = body.action
  if (typeof action !== 'string' || !AUTH_ACTIONS.has(action)) return null

  if (action === 'logout') {
    await appAuth.logout()
    return json({ ok: true })
  }

  if (action === 'reset') {
    const token = typeof body.token === 'string' ? body.token : ''
    const password = typeof body.password === 'string' ? body.password : ''
    if (!/^[a-zA-Z0-9]{16,128}$/.test(token) || !isValidPassword(password))
      return json({ error: 'credentials' }, 400)
    const limited = await enforceAuthRateLimitShared(request, 'reset', token.slice(0, 16))
    if (limited) return limited
    try {
      const payload = await getWaselPayload()
      await payload.resetPassword({
        collection: 'users',
        data: { token, password },
        overrideAccess: true,
      })
      return json({ ok: true })
    } catch (err) {
      logRouteError(route, 'reset', err)
      return json({ error: 'resetFailed' }, 400)
    }
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!isValidEmail(email)) return json({ error: 'credentials' }, 400)

  if (action === 'forgot') {
    const limited = await enforceAuthRateLimitShared(request, 'forgot', email)
    if (limited) return limited
    try {
      const payload = await getWaselPayload()
      await payload.forgotPassword({ collection: 'users', data: { email } })
    } catch (err) {
      logRouteError(route, 'forgot', err) // never reveal whether the account exists
    }
    return json({ ok: true })
  }

  const password = typeof body.password === 'string' ? body.password : ''
  if (!isValidPassword(password)) return json({ error: 'credentials' }, 400)
  const limited = await enforceAuthRateLimitShared(request, action, email)
  if (limited) return limited

  try {
    if (action === 'signup') {
      const payload = await getWaselPayload()
      await payload.create({
        collection: 'users',
        overrideAccess: false,
        context: { waselSignup: true },
        data: { email, password },
      })
      // The account exists but cannot sign in until the emailed link is opened.
      return json({ error: 'verifyEmail', created: true }, 403)
    }
    await appAuth.login(email, password)
    return json({ ok: true })
  } catch (err) {
    logRouteError(route, 'auth', err)
    // Payload answers 403 for an unverified account (401 for bad credentials / lockout).
    if ((err as { status?: number })?.status === 403) return json({ error: 'verifyEmail' }, 403)
    return json({ error: 'authFailed' }, 400)
  }
}
