const KEY = 'churnlens.session'

/** Random, anonymous per-browser id (no personal data). Falls back to memory if storage is blocked. */
let memo = null
export function getSessionId() {
  if (memo) return memo
  try {
    const existing = localStorage.getItem(KEY)
    if (existing) return (memo = existing)
  } catch { /* storage unavailable */ }
  const id = 'sess-' + Array.from(crypto.getRandomValues(new Uint8Array(5))).map((b) => b.toString(16).padStart(2, '0')).join('')
  try { localStorage.setItem(KEY, id) } catch { /* ignore */ }
  return (memo = id)
}
