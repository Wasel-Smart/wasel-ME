// Structured error logging for route handlers. One line per failure so
// container logs stay greppable and can feed a log drain unchanged.

export function logRouteError(route: string, action: unknown, err: unknown) {
  const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err)
  console.error(
    JSON.stringify({
      ts: new Date().toISOString(),
      level: 'error',
      route,
      action: typeof action === 'string' ? action : undefined,
      message,
    }),
  )
}
