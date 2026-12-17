import { motion } from 'framer-motion'

/** Pill segmented control with an animated highlight. */
export function Segmented({ value, onChange, options, disabled = false, name }) {
  return (
    <div role="radiogroup" aria-label={name} className={`inline-flex flex-wrap gap-1 rounded-xl border border-ink-700 bg-ink-900/80 p-1 ${disabled ? 'opacity-50' : ''}`}>
      {options.map((o) => {
        const val = typeof o === 'object' ? o.value : o
        const label = typeof o === 'object' ? o.label : o
        const active = val === value
        return (
          <button
            key={String(val)} type="button" role="radio" aria-checked={active} disabled={disabled}
            onClick={() => onChange(val)}
            className={`relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${active ? 'text-white' : 'text-fg-soft hover:text-fg'}`}
          >
            <motion.span aria-hidden className="absolute inset-0 rounded-lg bg-gradient-to-r from-electric to-violet" initial={false}
              animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.92 }} transition={{ duration: 0.22, ease: 'easeOut' }} />
            <span className="relative">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Big selectable option cards (used for contract / payment). */
export function ChoiceCards({ value, onChange, options, columns = 'sm:grid-cols-3', name }) {
  return (
    <div role="radiogroup" aria-label={name} className={`grid gap-2.5 ${columns}`}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <motion.button
            key={o.value} type="button" role="radio" aria-checked={active} onClick={() => onChange(o.value)}
            whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}
            className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${active ? 'border-electric bg-electric/10 shadow-glow' : 'border-ink-700 bg-ink-900/60 hover:border-ink-600'}`}
          >
            <div className={`text-sm font-semibold ${active ? 'text-fg' : 'text-fg-soft'}`}>{o.label}</div>
            {o.hint && <div className="mt-0.5 text-xs text-fg-mute">{o.hint}</div>}
          </motion.button>
        )
      })}
    </div>
  )
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1.5 text-xs text-rose-300">{error}</p> : hint ? <p className="mt-1.5 text-xs text-fg-mute">{hint}</p> : null}
    </div>
  )
}

export function Select({ value, onChange, options, id, allLabel }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input appearance-none bg-[length:16px] pr-9"
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237E89AA' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}>
      {allLabel && <option value="All">{allLabel}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}
