const GEOAPIFY_REQUEST_TIMEOUT_MS = 10_000

export async function fetchGeoapifyJson(url, operation) {
  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, GEOAPIFY_REQUEST_TIMEOUT_MS)
  try {
    let response
    try {
      response = await fetch(url, { signal: controller.signal })
    } catch {
      console.warn(`[Geoapify] ${operation} ${timedOut ? `timed out after ${GEOAPIFY_REQUEST_TIMEOUT_MS}ms` : 'request failed'}.`)
      return { ok: false }
    }
    if (!response.ok) {
      console.warn(`[Geoapify] ${operation} failed with HTTP ${response.status}.`)
      return { ok: false }
    }
    try {
      return { ok: true, payload: await response.json() }
    } catch {
      console.warn(`[Geoapify] ${operation} ${timedOut ? `timed out after ${GEOAPIFY_REQUEST_TIMEOUT_MS}ms` : 'returned an unreadable response'}.`)
      return { ok: false }
    }
  } finally {
    clearTimeout(timeoutId)
  }
}
