import { useAsync } from './useAsync'
import { api } from '../services/api'

export function useAnalytics(filters) {
  const key = JSON.stringify(filters)
  return useAsync((signal) => api.analytics(filters, signal), [key])
}
