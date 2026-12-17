import { motion } from 'framer-motion'
import { C } from '../lib/colors'

export function ChartCard({ title, subtitle, children, height = 280, className = '', right }) {
  return (
    <motion.section className={`panel p-5 ${className}`} whileHover={{ borderColor: 'rgba(76,125,255,0.35)' }} transition={{ duration: 0.2 }}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-fg">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] leading-snug text-fg-mute">{subtitle}</p>}
        </div>
        {right}
      </div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.15 }} style={{ height }}>
        {children}
      </motion.div>
    </motion.section>
  )
}

export function ChartTip({ active, payload, label, fmt }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-ink-600 bg-ink-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label != null && <div className="mb-1 font-semibold text-fg">{label}</div>}
      {payload.filter((p) => p.value != null).map((p) => (
        <div key={p.dataKey || p.name} className="flex items-center justify-between gap-4 text-fg-soft">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />{p.name}</span>
          <b className="tnum text-fg">{fmt ? fmt(p.value, p) : Number(p.value).toLocaleString()}</b>
        </div>
      ))}
    </div>
  )
}

export const axisProps = { stroke: C.axis, tick: { fill: C.axis, fontSize: 12 }, tickLine: false, axisLine: { stroke: C.grid } }
export const gridProps = { stroke: C.grid, strokeDasharray: '3 5', vertical: false }
export const legendStyle = { fontSize: 12, color: '#B4BEDB', paddingTop: 6 }
