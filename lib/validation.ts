// Pure validation helpers shared by every /api/wasel/* route.
// Kept dependency-free so they can be unit-tested without a server.

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function isValidPassword(password: string): boolean {
  return password.length >= 12 && password.length <= 72
}

/**
 * Document IDs arrive either as JSON strings ("42") or as raw numbers (42),
 * depending on which screen sent the request. Both are valid; everything
 * else is rejected.
 */
export function isValidId(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 && value <= 999_999_999_999_999_999
  }
  return typeof value === 'string' && /^\d{1,18}$/.test(value)
}

/** Parse a validated id into the number Payload expects. */
export function toId(value: unknown): number | null {
  return isValidId(value) ? Number(value) : null
}

export function isValidText(value: unknown, min = 2, max = 120): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max
}
