import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'

export default function StatusPill() {
  const { data, error, loading, reload } = useAsync((s) => api.health(s), [])
  useEffect(() => { const t = setInterval(reload, 30000); return () => clearInterval(t) }, [reload])
  const ok = data?.model_loaded && !error
  const label = loading && !data ? 'Connecting' : error ? 'API offline' : ok ? 'Model online' : 'Model unavailable'
  const color = loading && !data ? '#FBBF24' : ok ? '#34D399' : '#F43F5E'
  const title = error ? error.message : data ? `TF ${data.versions.tensorflow} - sklearn ${data.versions.scikit_learn} - input ${data.model_input_shape?.[1]}` : ''
  return (
    <button onClick={reload} title={title} className="flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/70 px-3 py-1.5 text-xs font-medium text-fg-soft hover:text-fg">
      <span className="relative flex h-2 w-2">
        {ok && <motion.span className="absolute inset-0 rounded-full" style={{ background: color }} animate={{ scale: [1, 2.4], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />}
        <span className="relative h-2 w-2 rounded-full" style={{ background: color }} />
      </span>
      {label}
    </button>
  )
}
