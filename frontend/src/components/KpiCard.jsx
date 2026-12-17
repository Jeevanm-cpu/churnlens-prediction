import { motion } from 'framer-motion'
import AnimatedNumber from './AnimatedNumber'

export default function KpiCard({ icon: Icon, label, value, decimals = 0, suffix = '', hint, color = '#4C7DFF' }) {
  return (
    <motion.div className="panel relative overflow-hidden p-5" whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25 blur-2xl" style={{ background: color }} />
      <div className="relative flex min-h-[2.5rem] items-center gap-2 text-sm leading-tight text-fg-soft">
        {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${color}1F`, color }}><Icon size={17} /></span>}
        {label}
      </div>
      <div className="relative mt-3 font-display text-4xl font-semibold leading-none text-fg">
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
      </div>
      {hint && <div className="relative mt-2 text-[13px] text-fg-mute">{hint}</div>}
    </motion.div>
  )
}
