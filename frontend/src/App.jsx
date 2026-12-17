import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import AppLayout from './layouts/AppLayout.jsx'
import Overview from './pages/Overview.jsx'
import Predict from './pages/Predict.jsx'
import Results from './pages/Results.jsx'
import Analytics from './pages/Analytics.jsx'
import Performance from './pages/Performance.jsx'
import History from './pages/History.jsx'
import About from './pages/About.jsx'

export default function App() {
  const location = useLocation()
  return (
    <AppLayout>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Overview />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/results" element={<Results />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/performance" element={<Performance />} />
          <Route path="/history" element={<History />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Overview />} />
        </Routes>
      </AnimatePresence>
    </AppLayout>
  )
}
