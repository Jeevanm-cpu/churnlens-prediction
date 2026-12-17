import { motion } from 'framer-motion'
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-ink-700/40 ${className}`} />
}

export function PageSkeleton({ cards = 4 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{Array.from({ length: cards + 1 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
    </div>
  )
}

export function ErrorState({ error, onRetry, title = 'Could not load data' }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-risk-high/10 text-rose-300"><AlertTriangle size={22} /></span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="max-w-md text-sm text-fg-soft">{error?.message || 'Something went wrong.'}</p>
      {onRetry && <button onClick={onRetry} className="btn-ghost mt-1"><RefreshCw size={15} /> Try again</button>}
    </motion.div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-electric/10 text-electric"><Icon size={22} /></span>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="max-w-md text-sm text-fg-soft">{children}</p>}
      {action}
    </div>
  )
}
