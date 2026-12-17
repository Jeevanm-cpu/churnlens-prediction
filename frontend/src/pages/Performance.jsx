import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BadgeCheck, Scale } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import KpiCard from '../components/KpiCard'
import { Segmented } from '../components/Controls'
import { ChartCard, ChartTip, axisProps, gridProps, legendStyle } from '../components/ChartCard'
import { DataBadge, Notice } from '../components/Badges'
import { ErrorState, PageSkeleton } from '../components/States'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import { C } from '../lib/colors'
import { pct } from '../lib/format'

const METRICS = [['accuracy', 'Accuracy', '#4C7DFF'], ['precision', 'Precision', '#8B5CF6'], ['recall', 'Recall', '#22D3EE'], ['f1', 'F1-score', '#34D399']]

function ConfusionMatrix({ cm }) {
  const [[tn, fp], [fn, tp]] = cm
  const cells = [
    { v: tn, label: 'True negative', sub: 'Stayed, predicted stay', good: true, row: tn + fp },
    { v: fp, label: 'False positive', sub: 'Stayed, predicted churn', good: false, row: tn + fp },
    { v: fn, label: 'False negative', sub: 'Churned, predicted stay', good: false, row: fn + tp },
    { v: tp, label: 'True positive', sub: 'Churned, predicted churn', good: true, row: fn + tp },
  ]
  const max = Math.max(tn, fp, fn, tp)
  return (
    <div>
      <div className="grid grid-cols-[auto_1fr_1fr] items-stretch gap-2 text-xs">
        <div />
        <div className="pb-1 text-center text-fg-mute">Predicted: No churn</div>
        <div className="pb-1 text-center text-fg-mute">Predicted: Churn</div>
        {[0, 1].map((r) => (
          <FragmentRow key={r} label={r === 0 ? 'Actual: No churn' : 'Actual: Churn'}>
            {cells.slice(r * 2, r * 2 + 2).map((c) => {
              const color = c.good ? '34,211,238' : '251,113,133'
              return (
                <div key={c.label} className="rounded-xl border p-3 text-center sm:p-4" style={{ background: `rgba(${color},${0.08 + 0.3 * (c.v / max)})`, borderColor: `rgba(${color},0.35)` }}>
                  <div className="font-display text-3xl font-semibold tnum sm:text-4xl">{c.v}</div>
                  <div className="mt-1 text-[13px] font-medium text-fg">{c.label}</div>
                  <div className="text-[11px] text-fg-mute">{pct(c.v / c.row)} of row</div>
                </div>
              )
            })}
          </FragmentRow>
        ))}
      </div>
    </div>
  )
}
const FragmentRow = ({ label, children }) => (<><div className="flex items-center justify-end pr-1 text-right text-fg-mute [writing-mode:vertical-rl] rotate-180 text-xs">{label}</div>{children}</>)

export default function Performance() {
  const { data, error, loading, reload } = useAsync((s) => api.performance(s), [])
  const [which, setWhich] = useState('improved')

  const hist = data?.training_history?.[which]?.history
  const rows = useMemo(() => (hist || []).map((h, i) => ({ epoch: i + 1, 'Training accuracy': h.accuracy, 'Validation accuracy': h.val_accuracy, 'Training loss': h.loss, 'Validation loss': h.val_loss })), [hist])
  const best = useMemo(() => (rows.length ? rows.reduce((a, b) => (b['Validation loss'] < a['Validation loss'] ? b : a)).epoch : null), [rows])

  if (loading && !data) return <PageTransition><PageHeader title="Model performance" /><PageSkeleton /></PageTransition>
  if (error && !data) return <PageTransition><PageHeader title="Model performance" /><ErrorState error={error} onRetry={reload} /></PageTransition>

  const ev = data.evaluation
  const imp = ev?.improved, orig = ev?.original
  const live = data.live_verification
  const matches = live && imp && JSON.stringify(live.confusion_matrix) === JSON.stringify(imp.confusion_matrix) && Math.abs(live.accuracy - imp.accuracy) < 1e-6

  const compare = imp && orig ? METRICS.map(([k, label]) => ({ name: label, 'Original DNN': orig[k], 'Improved DNN': imp[k] })) : []

  return (
    <PageTransition>
      <PageHeader
        title="Model performance"
        description={`Test-set results for the improved, class-weighted DNN (${ev?.test_records?.toLocaleString()} held-out records, threshold ${ev?.threshold}).`}
        actions={matches ? <span className="inline-flex items-center gap-1.5 rounded-full border border-risk-low/30 bg-risk-low/10 px-3 py-1.5 text-xs font-medium text-emerald-300"><BadgeCheck size={14} /> Re-verified from the saved model at start-up</span> : null}
      />
      <Stagger className="space-y-5">
        <Item className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {METRICS.map(([k, label, color]) => <KpiCard key={k} label={label} value={imp[k] * 100} decimals={2} suffix="%" color={color} hint={`Original: ${pct(orig[k], 2)}`} />)}
        </Item>

        <Item>
          <section className="panel flex gap-4 p-5">
            <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet/15 text-violet"><Scale size={19} /></span>
            <div>
              <h2 className="text-base font-semibold">Why class weighting changed the numbers</h2>
              <p className="mt-1 max-w-4xl text-sm leading-relaxed text-fg-soft">
                Only about one in four customers churn, so the original network learned to favour the majority class and caught just {pct(orig.recall, 2)} of churners. Balanced class weights make a missed churner cost more during training. Recall rose to {pct(imp.recall, 2)} and F1 from {pct(orig.f1, 2)} to {pct(imp.f1, 2)}, so more churners are found. The price is that accuracy fell from {pct(orig.accuracy, 2)} to {pct(imp.accuracy, 2)} and precision from {pct(orig.precision, 2)} to {pct(imp.precision, 2)}: more loyal customers get flagged by mistake.
              </p>
            </div>
          </section>
        </Item>

        <Item className="flex flex-wrap items-center gap-3">
          <Segmented name="Model" value={which} onChange={setWhich} options={[{ value: 'improved', label: 'Improved DNN (class-weighted)' }, { value: 'original', label: 'Original DNN' }]} />
          <DataBadge>Values from your notebook outputs</DataBadge>
        </Item>

        <Item className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <section className="panel p-5">
            <h3 className="text-base font-semibold">Confusion matrix</h3>
            <p className="mb-4 mt-0.5 text-[13px] text-fg-mute">Test set, {ev[which].name}</p>
            <ConfusionMatrix cm={ev[which].confusion_matrix} />
          </section>
          <ChartCard title="Original vs improved DNN" subtitle="Same test set, same 0.5 threshold" height={300}>
            <ResponsiveContainer>
              <BarChart data={compare} barGap={6} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid {...gridProps} /><XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
                <Tooltip content={<ChartTip fmt={(v) => pct(v, 2)} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Legend wrapperStyle={legendStyle} iconType="circle" />
                <Bar dataKey="Original DNN" fill="#64748B" radius={[8, 8, 0, 0]} animationDuration={900} />
                <Bar dataKey="Improved DNN" fill={C.actual} radius={[8, 8, 0, 0]} animationDuration={900} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </Item>

        <Item className="panel overflow-x-auto p-5">
          <table className="w-full min-w-[480px] text-sm">
            <thead><tr className="text-left text-fg-mute"><th className="pb-2 font-medium">Metric</th><th className="pb-2 font-medium">Original DNN</th><th className="pb-2 font-medium">Improved DNN</th><th className="pb-2 font-medium">Change</th></tr></thead>
            <tbody>
              {METRICS.map(([k, label]) => {
                const d = (imp[k] - orig[k]) * 100
                return (
                  <tr key={k} className="border-t border-ink-700/60">
                    <td className="py-2.5 font-medium">{label}</td><td className="tnum">{pct(orig[k], 2)}</td><td className="tnum">{pct(imp[k], 2)}</td>
                    <td className="tnum font-semibold" style={{ color: d >= 0 ? C.low : C.high }}>{d > 0 ? '+' : ''}{d.toFixed(2)} pts</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Item>

        {!data.history_available ? (
          <Item><Notice tone="warn">Training history file is missing, so the curves are not shown. They are never simulated.</Notice></Item>
        ) : (
          <Item className="grid gap-5 xl:grid-cols-2">
            <ChartCard title="Training and validation accuracy" subtitle={`${rows.length} epochs run${which === 'improved' ? ` - early stopping kept the best weights (lowest validation loss, epoch ${best})` : ''}`}>
              <ResponsiveContainer>
                <LineChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid {...gridProps} /><XAxis dataKey="epoch" {...axisProps} /><YAxis {...axisProps} domain={['auto', 'auto']} tickFormatter={(v) => v.toFixed(2)} />
                  <Tooltip content={<ChartTip fmt={(v) => v.toFixed(4)} />} />
                  <Legend wrapperStyle={legendStyle} iconType="circle" />
                  {best && <ReferenceLine x={best} stroke="#7E89AA" strokeDasharray="4 4" />}
                  <Line dataKey="Training accuracy" stroke={C.actual} strokeWidth={2.5} dot={false} animationDuration={1000} />
                  <Line dataKey="Validation accuracy" stroke={C.stay} strokeWidth={2.5} dot={false} animationDuration={1000} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Training and validation loss" subtitle="Binary cross-entropy per epoch">
              <ResponsiveContainer>
                <LineChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid {...gridProps} /><XAxis dataKey="epoch" {...axisProps} /><YAxis {...axisProps} domain={['auto', 'auto']} tickFormatter={(v) => v.toFixed(2)} />
                  <Tooltip content={<ChartTip fmt={(v) => v.toFixed(4)} />} />
                  <Legend wrapperStyle={legendStyle} iconType="circle" />
                  {best && <ReferenceLine x={best} stroke="#7E89AA" strokeDasharray="4 4" />}
                  <Line dataKey="Training loss" stroke={C.predicted} strokeWidth={2.5} dot={false} animationDuration={1000} />
                  <Line dataKey="Validation loss" stroke={C.churn} strokeWidth={2.5} dot={false} animationDuration={1000} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            <div className="xl:col-span-2 text-xs leading-relaxed text-fg-mute">{data.training_history._provenance}</div>
          </Item>
        )}
      </Stagger>
    </PageTransition>
  )
}
