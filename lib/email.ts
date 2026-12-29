import type { EmailAdapter } from 'payload'

// Dependency-free transactional email via the Resend HTTP API.
// Production requires RESEND_API_KEY (+ a verified sender in EMAIL_FROM_ADDRESS).
// In development, with no key set, the message is logged so verify/reset links can be copied.

export const siteUrl = () => {
  const configured = process.env.WASEL_SITE_URL
  if (!configured) {
    if (
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PHASE !== 'phase-production-build'
    )
      throw new Error('WASEL_SITE_URL must be configured in production')
    return 'http://localhost:3000'
  }

  const url = new URL(configured)
  if (
    url.protocol !== 'https:' &&
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== 'phase-production-build'
  )
    throw new Error('WASEL_SITE_URL must use HTTPS in production')
  return url.toString().replace(/\/$/, '')
}

export const resendEmailAdapter: EmailAdapter = ({ payload }) => {
  const defaultFromAddress = process.env.EMAIL_FROM_ADDRESS || 'no-reply@wasel.local'
  const defaultFromName = process.env.EMAIL_FROM_NAME || 'Wasel'
  return {
    name: 'resend-http',
    defaultFromAddress,
    defaultFromName,
    sendEmail: async (message) => {
      const key = process.env.RESEND_API_KEY
      const to = Array.isArray(message.to) ? message.to.map(String) : [String(message.to)]
      if (process.env.NODE_ENV === 'production') {
        if (!key) throw new Error('RESEND_API_KEY is not set; cannot send email')
        if (!process.env.EMAIL_FROM_ADDRESS)
          throw new Error('EMAIL_FROM_ADDRESS is not set; cannot send email')
      }
      if (!key) {
        payload.logger.info(
          `[dev email] to=${to.join(',')} subject=${String(message.subject)}\n${String(message.html ?? message.text ?? '')}`,
        )
        return { dev: true }
      }
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `${defaultFromName} <${defaultFromAddress}>`,
          to,
          subject: String(message.subject ?? ''),
          html: message.html ? String(message.html) : undefined,
          text: message.text ? String(message.text) : undefined,
        }),
      })
      if (!res.ok) throw new Error(`Email provider rejected the message (${res.status})`)
      return res.json()
    },
  }
}

function layout(
  titleEn: string,
  titleAr: string,
  bodyEn: string,
  bodyAr: string,
  cta: string,
  url: string,
) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;background:#061726;color:#EAF7FF;border-radius:16px">
<h2 style="margin:0 0 12px">${titleEn} · ${titleAr}</h2>
<p style="line-height:1.6">${bodyEn}</p>
<p dir="rtl" style="line-height:1.8">${bodyAr}</p>
<p style="margin:24px 0"><a href="${url}" style="background:#16C7F2;color:#061726;padding:12px 22px;border-radius:10px;font-weight:bold;text-decoration:none">${cta}</a></p>
<p style="font-size:12px;color:#99B8D2;word-break:break-all">${url}</p>
<p style="font-size:12px;color:#99B8D2">If you didn't request this, ignore this email. · إذا لم تطلب ذلك، تجاهل هذه الرسالة.</p>
</div>`
}

const safeToken = (token: string) => token.replace(/[^a-zA-Z0-9]/g, '')

export const verifyEmailHtml = (token: string) =>
  layout(
    'Verify your email',
    'تأكيد بريدك الإلكتروني',
    'Confirm your email address to activate your Wasel account.',
    'أكّد بريدك الإلكتروني لتفعيل حسابك في واصل.',
    'Verify email / تأكيد',
    `${siteUrl()}/api/wasel/auth?action=verify&token=${safeToken(token)}`,
  )

export const resetPasswordHtml = (token: string) =>
  layout(
    'Reset your password',
    'إعادة تعيين كلمة المرور',
    'Use the button below to choose a new password. The link expires in one hour.',
    'استخدم الزر أدناه لاختيار كلمة مرور جديدة. ينتهي الرابط خلال ساعة.',
    'Reset password / إعادة التعيين',
    `${siteUrl()}/reset-password?token=${safeToken(token)}`,
  )
