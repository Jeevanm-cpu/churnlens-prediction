import { Database, ShieldAlert } from 'lucide-react'
import { RISK_COLOR } from '../lib/colors'

export function RiskBadge({ risk, size = 'md' }) {
  const color = RISK_COLOR[risk] || '#7E89AA'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'}`}
      style={{ color, background: `${color}1A`, boxShadow: `inset 0 0 0 1px ${color}40` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {risk} risk
    </span>
  )
}

export function PredictionBadge({ prediction }) {
  const churn = prediction === 'Churn'
  const color = churn ? '#FB7185' : '#22D3EE'
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ color, background: `${color}1A`, boxShadow: `inset 0 0 0 1px ${color}40` }}>
      {prediction}
    </span>
  )
}

export function DataBadge({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-electric/30 bg-electric/10 px-2.5 py-1 text-xs font-medium text-blue-200">
      <Database size={12} /> {children}
    </span>
  )
}

export function Notice({ children, tone = 'info' }) {
  const styles = tone === 'warn' ? 'border-risk-medium/30 bg-risk-medium/10 text-amber-200' : 'border-electric/25 bg-electric/10 text-blue-100'
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${styles}`}>
      <ShieldAlert size={16} className="mt-0.5 shrink-0" /> <div>{children}</div>
    </div>
  )
}
