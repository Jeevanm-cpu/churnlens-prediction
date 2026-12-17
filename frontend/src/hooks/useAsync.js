import { useCallback, useEffect, useRef, useState } from 'react'

/** Runs `fn(signal)` on mount and whenever `deps` change. Stale responses are ignored. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const ctl = useRef(null)
  const run = useCallback(() => {
    ctl.current?.abort()
    const c = new AbortController()
    ctl.current = c
    setState((s) => ({ ...s, loading: true, error: null }))
    fn(c.signal)
      .then((data) => { if (!c.signal.aborted) setState({ data, error: null, loading: false }) })
      .catch((error) => { if (error.name !== 'AbortError' && !c.signal.aborted) setState((s) => ({ data: s.data, error, loading: false })) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run(); return () => ctl.current?.abort() }, [run])
  return { ...state, reload: run }
}
