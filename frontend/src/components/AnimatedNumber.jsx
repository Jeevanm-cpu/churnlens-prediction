import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

/** Counts up to `value` whenever it changes. */
export default function AnimatedNumber({ value, decimals = 0, suffix = '', prefix = '', duration = 1.1, className = '' }) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  const from = useRef(0)
  useEffect(() => {
    if (value == null || Number.isNaN(value)) return
    if (reduce) { setDisplay(value); return }
    const controls = animate(from.current, value, {
      duration, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { from.current = v; setDisplay(v) },
    })
    return () => controls.stop()
  }, [value, duration, reduce])
  return (
    <span className={`tnum ${className}`}>
      {prefix}{Number(display).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}
    </span>
  )
}
