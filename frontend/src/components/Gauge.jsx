import { motion, useReducedMotion } from 'framer-motion'
import AnimatedNumber from './AnimatedNumber'
import { C } from '../lib/colors'

// Semicircle gauge. The three arcs are the documented presentation bands
// (Low < 30%, Medium 30-60%, High >= 60%); the needle shows the model's sigmoid output.
const CX = 160, CY = 160, R = 126
const pt = (p, r = R) => {
  const a = Math.PI * (1 - p)
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)]
}
const arc = (p0, p1, r = R) => {
  const [x0, y0] = pt(p0, r), [x1, y1] = pt(p1, r)
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`
}
const GAP = 0.006

export default function Gauge({ probability, risk }) {
  const reduce = useReducedMotion()
  const angle = probability * 180 - 90
  const color = { Low: C.low, Medium: C.medium, High: C.high }[risk]
  const [tx0, ty0] = pt(0.5, R - 26), [tx1, ty1] = pt(0.5, R + 14)
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <svg viewBox="0 0 320 190" className="w-full overflow-visible" role="img" aria-label={`Churn probability ${(probability * 100).toFixed(1)} percent, ${risk} risk`}>
        <defs>
          <filter id="g-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
        </defs>
        <path d={arc(0, 1)} stroke="#0E1527" strokeWidth="26" fill="none" strokeLinecap="round" />
        {[[0, 0.3, C.low], [0.3, 0.6, C.medium], [0.6, 1, C.high]].map(([a, b, col], i) => (
          <motion.path key={i} d={arc(a + GAP, b - GAP)} stroke={col} strokeWidth="14" fill="none" strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.9 }}
            transition={{ duration: 0.7, delay: 0.1 + i * 0.18, ease: 'easeOut' }} />
        ))}
        {/* decision threshold tick at 0.5 */}
        <line x1={tx0} y1={ty0} x2={tx1} y2={ty1} stroke="#E6EBFA" strokeWidth="1.5" strokeDasharray="2 3" opacity="0.7" />
        <text x={tx1} y={ty1 - 6} textAnchor="middle" fontSize="9.5" fill="#B4BEDB">0.5 threshold</text>
        <text x={pt(0, R)[0]} y={CY + 24} textAnchor="middle" fontSize="10" fill="#7E89AA">0%</text>
        <text x={pt(1, R)[0]} y={CY + 24} textAnchor="middle" fontSize="10" fill="#7E89AA">100%</text>

        {/* needle */}
        <motion.g
          style={{ transformOrigin: `${CX}px ${CY}px`, transformBox: 'view-box' }}
          initial={{ rotate: reduce ? angle : -90 }} animate={{ rotate: angle }}
          transition={{ type: 'spring', stiffness: 46, damping: 12, delay: 0.55 }}
        >
          <path d={`M ${CX - 5} ${CY} L ${CX} ${CY - (R - 22)} L ${CX + 5} ${CY} Z`} fill={color} />
          <circle cx={CX} cy={CY} r="9" fill="#0A1020" stroke={color} strokeWidth="3" />
        </motion.g>
      </svg>
      <div className="mt-1 text-center">
        <div className="font-display text-5xl font-semibold leading-none sm:text-6xl" style={{ color }}>
          <AnimatedNumber value={probability * 100} decimals={1} suffix="%" duration={1.5} />
        </div>
      </div>
    </div>
  )
}
