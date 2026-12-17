import { motion } from 'framer-motion'

// One orchestrated entrance per page: children rise in with a short stagger.
const container = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } } }

export const Stagger = ({ children, className = '' }) => (
  <motion.div variants={container} initial="hidden" animate="show" className={className}>{children}</motion.div>
)
export const Item = ({ children, className = '' }) => (
  <motion.div variants={item} className={className}>{children}</motion.div>
)
