import { cookies } from 'next/headers'
import { getPayload, JWTAuthentication } from 'payload'
import config from '@/payload.config'

const SESSION = 'app-session'
export const getWaselPayload = () => getPayload({ config })

export function createAppAuth(collection: 'users') {
  return {
    async currentUser() {
      const token = (await cookies()).get(SESSION)?.value
      if (!token) return null
      const payload = await getWaselPayload()
      // payload.auth() only runs the admin collection's strategies. Verify rider tokens
      // with Payload's own JWT verifier, using isolated headers so a CMS cookie can never match.
      const { user } = await JWTAuthentication({
        headers: new Headers({ Authorization: `JWT ${token}`, DisableAutologin: 'true' }),
        payload,
      })
      return user?.collection === collection ? user : null
    },
    async login(email: string, password: string) {
      const payload = await getWaselPayload()
      const result = await payload.login({
        collection,
        data: { email, password },
        overrideAccess: false,
      })
      if (!result.token || !result.exp) throw new Error('Session unavailable')
      ;(await cookies()).set(SESSION, result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        expires: new Date(result.exp * 1000),
      })
    },
    async logout() {
      const user = await this.currentUser()
      ;(await cookies()).delete(SESSION)
      if (!user?._sid) return
      // Revoke server-side so a copied token stops working. System operation: riders have no update access.
      const payload = await getWaselPayload()
      const current = await payload.findByID({
        collection,
        id: user.id,
        overrideAccess: true,
        showHiddenFields: true,
        depth: 0,
      })
      await payload.update({
        collection,
        id: user.id,
        overrideAccess: true,
        depth: 0,
        data: { sessions: (current.sessions ?? []).filter((session) => session.id !== user._sid) },
      })
    },
  }
}

export const appAuth = createAppAuth('users')
