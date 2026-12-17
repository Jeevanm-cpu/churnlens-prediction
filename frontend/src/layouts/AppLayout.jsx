import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, BrainCircuit, FileSearch, Gauge as GaugeIcon, History, Info, LayoutDashboard, Menu, X } from 'lucide-react'
import StatusPill from '../components/StatusPill'

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/predict', label: 'Predict churn', icon: BrainCircuit },
  { to: '/results', label: 'Latest result', icon: GaugeIcon },
  { to: '/analytics', label: 'Customer analytics', icon: BarChart3 },
  { to: '/performance', label: 'Model performance', icon: FileSearch },
  { to: '/history', label: 'History', icon: History },
  { to: '/about', label: 'About project', icon: Info },
]

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-9 w-9" />
      <div className="leading-tight">
        <div className="font-display text-lg font-semibold">Churnlens</div>
        <div className="text-xs text-fg-mute">DNN churn prediction</div>
      </div>
    </div>
  )
}

function NavList({ onNavigate }) {
  return (
    <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate} className="relative rounded-xl px-3 py-2.5 text-sm font-medium">
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-electric/30 bg-gradient-to-r from-electric/20 to-violet/10" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className={`relative flex items-center gap-3 transition-colors ${isActive ? 'text-fg' : 'text-fg-mute hover:text-fg-soft'}`}>
                <Icon size={18} className={isActive ? 'text-cyan' : ''} /> {label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AppLayout({ children }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }) }, [pathname])

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-ink-700/60 bg-ink-900/70 p-5 backdrop-blur-xl lg:flex">
        <Logo />
        <NavList />
        <div className="mt-auto rounded-xl border border-ink-700/70 bg-ink-850/70 p-3.5 text-xs leading-relaxed text-fg-mute">
          Trained on IBM Telco data. No complaints field exists in the dataset, so complaints are not used.
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-700/60 bg-ink-950/80 px-4 py-3 backdrop-blur-xl lg:px-8">
        <button className="rounded-lg p-2 text-fg-soft hover:bg-white/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="lg:hidden"><span className="font-display font-semibold">Churnlens</span></div>
        <div className="hidden lg:block text-sm text-fg-mute">Customer churn prediction platform</div>
        <StatusPill />
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="absolute inset-y-0 left-0 w-72 border-r border-ink-700 bg-ink-900 p-5">
              <div className="flex items-center justify-between"><Logo /><button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/5"><X size={18} /></button></div>
              <NavList onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-[1400px] px-4 py-8 lg:px-8">{children}</main>
    </div>
  )
}
