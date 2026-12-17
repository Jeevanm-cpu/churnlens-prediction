import { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext(null)
const KEY = 'churnlens.lastResult'

export function PredictionProvider({ children }) {
  const [result, setResult] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null }
  })
  useEffect(() => {
    try { result ? sessionStorage.setItem(KEY, JSON.stringify(result)) : sessionStorage.removeItem(KEY) } catch { /* ignore */ }
  }, [result])
  return <Ctx.Provider value={{ result, setResult }}>{children}</Ctx.Provider>
}
export const usePrediction = () => useContext(Ctx)
