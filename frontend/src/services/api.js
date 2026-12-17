const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', details = [] } = {}) {
    super(message)
    this.status = status
    this.code = code
    this.details = details // [{ field, message }]
  }
}

async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError('Cannot reach the API. Start the backend (uvicorn app.main:app --port 8000) and try again.', { code: 'network' })
  }
  let data = null
  try { data = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    const err = data?.error
    throw new ApiError(err?.message || `Request failed (${res.status})`, { status: res.status, code: err?.code, details: err?.details || [] })
  }
  return data
}

const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '' && v !== 'All') p.set(k, v) })
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const api = {
  health: (signal) => request('/api/health', { signal }),
  predict: (customer, { save = true, sessionId } = {}) =>
    request(`/api/predict?save=${save}`, { method: 'POST', body: customer, headers: sessionId ? { 'X-Session-Id': sessionId } : {} }),
  analytics: (filters, signal) => request(`/api/analytics${qs(filters)}`, { signal }),
  performance: (signal) => request('/api/model/performance', { signal }),
  modelInfo: (signal) => request('/api/model/info', { signal }),
  history: (params, signal) => request(`/api/history${qs(params)}`, { signal }),
  deleteHistory: (id) => request(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearHistory: () => request('/api/history', { method: 'DELETE' }),
}
