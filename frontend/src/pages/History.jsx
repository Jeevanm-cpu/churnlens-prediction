import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { History as HistoryIcon, RefreshCw, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import KpiCard from '../components/KpiCard'
import Modal from '../components/Modal'
import { Segmented } from '../components/Controls'
import { Notice, PredictionBadge, RiskBadge } from '../components/Badges'
import { EmptyState, ErrorState, Skeleton } from '../components/States'
import { useAsync } from '../hooks/useAsync'
import { getSessionId } from '../hooks/useSessionId'
import { api } from '../services/api'
import { dateTime, money, pct } from '../lib/format'

export default function History() {
  const [prediction, setPrediction] = useState('All')
  const [risk, setRisk] = useState('All')
  const [mine, setMine] = useState('all')
  const sessionId = getSessionId()
  const { data, error, loading, reload } = useAsync(
    (s) => api.history({ prediction, risk, session_id: mine === 'mine' ? sessionId : undefined, limit: 200 }, s),
    [prediction, risk, mine],
  )
  const [confirm, setConfirm] = useState(null) // { type: 'one'|'all', id? }
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)

  const doDelete = async () => {
    setBusy(true); setActionError(null)
    try {
      confirm.type === 'all' ? await api.clearHistory() : await api.deleteHistory(confirm.id)
      setConfirm(null); reload()
    } catch (e) { setActionError(e.message) } finally { setBusy(false) }
  }
  const s = data?.summary
  const filtered = prediction !== 'All' || risk !== 'All' || mine === 'mine'

  return (
    <PageTransition>
      <PageHeader
        title="Prediction history"
        description="Predictions saved from this app. Only the result, contract, tenure and monthly charge are stored. No gender, age or payment details."
        actions={<>
          <button className="btn-ghost" onClick={reload}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh</button>
          <button className="btn-danger" disabled={!s?.all_saved} onClick={() => setConfirm({ type: 'all' })}><Trash2 size={15} /> Clear all</button>
        </>}
      />
      {error && !data ? <ErrorState error={error} onRetry={reload} /> : (
        <Stagger className="space-y-5">
          <Item className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Saved predictions" value={s?.all_saved ?? 0} color="#4C7DFF" />
            <KpiCard label="Predicted churn" value={s?.churn ?? 0} color="#FB7185" />
            <KpiCard label="Predicted no churn" value={s?.no_churn ?? 0} color="#22D3EE" />
            <KpiCard label="High risk" value={s?.high_risk ?? 0} color="#F43F5E" />
          </Item>

          <Item className="panel flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
            <div className="flex items-center gap-2"><span className="text-sm text-fg-mute">Prediction</span><Segmented name="Prediction filter" value={prediction} onChange={setPrediction} options={['All', 'Churn', 'No Churn']} /></div>
            <div className="flex items-center gap-2"><span className="text-sm text-fg-mute">Risk</span><Segmented name="Risk filter" value={risk} onChange={setRisk} options={['All', 'Low', 'Medium', 'High']} /></div>
            <div className="flex items-center gap-2"><span className="text-sm text-fg-mute">Source</span><Segmented name="Session filter" value={mine} onChange={setMine} options={[{ value: 'all', label: 'Everyone' }, { value: 'mine', label: 'This browser' }]} /></div>
          </Item>

          <Item>
            <section className="panel overflow-hidden">
              {loading && !data ? <div className="space-y-2 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
                : !data.items.length ? (
                  <EmptyState icon={HistoryIcon} title={filtered ? 'No predictions match these filters' : 'No saved predictions yet'}
                    action={!filtered && <Link to="/predict" className="btn-primary mt-1">Predict a customer</Link>}>
                    {filtered ? 'Change or clear a filter to see more.' : 'Predictions you save appear here.'}
                  </EmptyState>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-sm">
                      <thead className="border-b border-ink-700/60 text-left text-fg-mute">
                        <tr>{['Date and time', 'Reference', 'Session', 'Customer', 'Prediction', 'Probability', 'Risk', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        <AnimatePresence initial={false}>
                          {data.items.map((r) => (
                            <motion.tr key={r.id} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }} className="border-b border-ink-700/40 last:border-0 hover:bg-white/[0.02]">
                              <td className="whitespace-nowrap px-4 py-3 text-fg-soft">{dateTime(r.created_at)}</td>
                              <td className="px-4 py-3 font-medium">{r.id}</td>
                              <td className="px-4 py-3 text-fg-mute">{r.session_id}{r.session_id === sessionId && <span className="ml-1.5 rounded bg-electric/15 px-1.5 py-0.5 text-[11px] text-blue-200">you</span>}</td>
                              <td className="px-4 py-3 text-fg-mute">{r.contract}, {r.tenure} mo, {money(r.monthly_charges, 0)}/mo</td>
                              <td className="px-4 py-3"><PredictionBadge prediction={r.prediction} /></td>
                              <td className="tnum px-4 py-3 font-semibold">{pct(r.churn_probability)}</td>
                              <td className="px-4 py-3"><RiskBadge risk={r.risk_category} size="sm" /></td>
                              <td className="px-4 py-3 text-right"><button className="rounded-lg p-2 text-fg-mute hover:bg-risk-high/10 hover:text-rose-300" aria-label={`Delete ${r.id}`} onClick={() => setConfirm({ type: 'one', id: r.id })}><Trash2 size={16} /></button></td>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                )}
            </section>
          </Item>
          {data && data.total > data.items.length && <Item><p className="text-xs text-fg-mute">Showing the latest {data.items.length} of {data.total}.</p></Item>}
        </Stagger>
      )}

      <Modal open={!!confirm} onClose={() => !busy && setConfirm(null)} title={confirm?.type === 'all' ? 'Clear all history?' : 'Delete this prediction?'}
        footer={<><button className="btn-ghost" disabled={busy} onClick={() => setConfirm(null)}>Cancel</button><button className="btn-danger" disabled={busy} onClick={doDelete}>{busy ? 'Deleting' : confirm?.type === 'all' ? 'Clear all' : 'Delete'}</button></>}>
        {confirm?.type === 'all' ? 'This permanently removes every saved prediction from the database for all sessions.' : `This permanently removes ${confirm?.id} from the database.`}
        {actionError && <div className="mt-3"><Notice tone="warn">{actionError}</Notice></div>}
      </Modal>
    </PageTransition>
  )
}
