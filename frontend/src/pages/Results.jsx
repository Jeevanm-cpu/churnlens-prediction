import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Database, History as HistoryIcon, Lightbulb, ShieldCheck, TrendingDown, TrendingUp, UserRound } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import Gauge from '../components/Gauge'
import AnimatedNumber from '../components/AnimatedNumber'
import { Notice, RiskBadge } from '../components/Badges'
import { EmptyState } from '../components/States'
import { usePrediction } from '../hooks/PredictionContext'
import { C, RISK_COLOR } from '../lib/colors'
import { FEATURE_LABELS } from '../lib/constants'
import { dateTime, money, pct } from '../lib/format'

const GROUPS = [
  ['Personal', ['gender', 'SeniorCitizen', 'Partner', 'Dependents']],
  ['Account', ['tenure', 'Contract']],
  ['Services', ['PhoneService', 'MultipleLines', 'InternetService']],
  ['Add-ons', ['OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies']],
  ['Billing', ['PaperlessBilling', 'PaymentMethod', 'MonthlyCharges', 'TotalCharges']],
]
const show = (k, v) => (k === 'SeniorCitizen' ? (v ? 'Yes' : 'No') : k === 'tenure' ? `${v} months` : k === 'MonthlyCharges' || k === 'TotalCharges' ? money(v) : v)

function ProbBar({ label, value, color, delay = 0 }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="text-fg-soft">{label}</span><b className="tnum text-fg">{pct(value, 2)}</b></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink-700/70">
        <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${value * 100}%` }} transition={{ duration: 1, delay, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  )
}

export default function Results() {
  const { result: r } = usePrediction()
  if (!r) {
    return (
      <PageTransition>
        <PageHeader title="Prediction results" />
        <div className="panel"><EmptyState icon={UserRound} title="No prediction yet" action={<Link to="/predict" className="btn-primary mt-1">Predict a customer</Link>}>
          Fill in the customer form and the result appears here.
        </EmptyState></div>
      </PageTransition>
    )
  }
  const churn = r.prediction === 'Churn'
  const accent = churn ? C.churn : C.stay
  const maxDelta = Math.max(1, ...r.what_if.map((w) => Math.abs(w.change_points)))

  return (
    <PageTransition>
      <PageHeader
        title="Prediction results"
        description={`Reference ${r.id} - ${dateTime(r.created_at)}${r.saved_to_history ? '' : ' - not saved to history'}`}
        actions={<><Link to="/predict" className="btn-ghost"><ArrowLeft size={15} /> New prediction</Link>{r.saved_to_history && <Link to="/history" className="btn-ghost"><HistoryIcon size={15} /> History</Link>}</>}
      />
      <Stagger className="space-y-5">
        <Item className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <section className="panel relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full opacity-20 blur-3xl" style={{ background: RISK_COLOR[r.risk_category] }} />
            <h2 className="relative text-sm font-medium text-fg-soft">Churn probability</h2>
            <div className="relative mt-2"><Gauge probability={r.churn_probability} risk={r.risk_category} /></div>
            <div className="relative mt-4 flex justify-center"><RiskBadge risk={r.risk_category} /></div>
          </section>

          <section className="panel flex flex-col justify-between gap-6 p-6">
            <div>
              <div className="text-sm text-fg-soft">Model classification</div>
              <div className="mt-1 flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: `${accent}1F`, color: accent }}>{churn ? <TrendingDown size={24} /> : <ShieldCheck size={24} />}</span>
                <div className="font-display text-5xl font-semibold" style={{ color: accent }}>{r.prediction}</div>
              </div>
              <p className="mt-3 text-sm text-fg-mute">Decision threshold {r.threshold.toFixed(1)} on the sigmoid output.</p>
            </div>
            <div className="space-y-4">
              <ProbBar label="Churn probability" value={r.churn_probability} color={C.churn} delay={0.2} />
              <ProbBar label="Non-churn probability" value={r.non_churn_probability} color={C.stay} delay={0.3} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[['Low', 'under 30%'], ['Medium', '30% to 60%'], ['High', '60% and above']].map(([k, rule]) => (
                <div key={k} className={`rounded-lg border px-2 py-2 ${k === r.risk_category ? 'bg-white/5' : 'border-ink-700/60 opacity-60'}`} style={k === r.risk_category ? { borderColor: `${RISK_COLOR[k]}80` } : {}}>
                  <div className="font-semibold" style={{ color: RISK_COLOR[k] }}>{k}</div><div className="text-fg-mute">{rule}</div>
                </div>
              ))}
            </div>
          </section>
        </Item>

        {r.warnings?.length > 0 && <Item><Notice tone="warn"><ul className="space-y-1">{r.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></Notice></Item>}

        <Item>
          <section className="panel p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb size={18} className="text-cyan" /> What this means</h2>
            <p className="mt-3 text-lg font-medium text-fg">{r.interpretation.headline}</p>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-fg-soft">{r.interpretation.detail}</p>
            <p className="mt-3 max-w-3xl border-l-2 border-ink-600 pl-3 text-sm leading-relaxed text-fg-mute">{r.interpretation.caveat}</p>
          </section>
        </Item>

        <Item className="grid gap-5 xl:grid-cols-2">
          <section className="panel p-6">
            <h2 className="text-lg font-semibold">Retention what-ifs</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-fg-mute">Each row re-runs the trained model with one change. These are simulations of the model, not guaranteed outcomes.</p>
            {r.what_if.length === 0 ? <p className="mt-4 text-sm text-fg-soft">No single-change scenarios apply to this profile.</p> : (
              <ul className="mt-4 space-y-3.5">
                {r.what_if.map((w, i) => {
                  const down = w.change_points < 0
                  return (
                    <li key={w.id}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-fg">{w.title}</span>
                        <span className="tnum shrink-0 font-semibold" style={{ color: down ? C.low : C.high }}>{w.change_points > 0 ? '+' : ''}{w.change_points.toFixed(1)} pts</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-700/70">
                        <motion.div className="h-full rounded-full" style={{ background: down ? C.low : C.high }} initial={{ width: 0 }} animate={{ width: `${(Math.abs(w.change_points) / maxDelta) * 100}%` }} transition={{ duration: 0.8, delay: 0.1 + i * 0.05 }} />
                      </div>
                      <div className="mt-1 flex justify-between text-xs text-fg-mute"><span>{w.description}</span><span className="tnum">now {pct(w.new_churn_probability)}</span></div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="panel p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Database size={17} className="text-electric" /> Dataset context</h2>
            {r.dataset_context ? (
              <>
                <p className="mt-1 text-[13px] text-fg-mute">Actual churn rate among real customers in the same segments (IBM Telco CSV).</p>
                <ul className="mt-4 space-y-3">
                  {r.dataset_context.map((c, i) => (
                    <li key={c.segment}>
                      <div className="flex justify-between text-sm"><span className="text-fg-soft">{c.segment}</span><b className="tnum">{pct(c.actual_churn_rate)}</b></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700/70"><motion.div className="h-full rounded-full bg-gradient-to-r from-electric to-violet" initial={{ width: 0 }} animate={{ width: `${Math.min(100, c.actual_churn_rate * 100 * 1.6)}%` }} transition={{ duration: 0.8, delay: i * 0.06 }} /></div>
                      <div className="mt-0.5 text-xs text-fg-mute">{c.customers.toLocaleString()} customers</div>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="mt-3 text-sm text-fg-soft">Add the dataset CSV to <code>data/</code> to see segment churn rates here.</p>}
          </section>
        </Item>

        <Item>
          <section className="panel p-6">
            <h2 className="text-lg font-semibold">Customer details</h2>
            <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              {GROUPS.map(([g, keys]) => (
                <div key={g}>
                  <h3 className="mb-2 text-sm font-semibold text-fg-soft">{g}</h3>
                  <dl className="space-y-1.5 text-sm">
                    {keys.map((k) => <div key={k} className="flex justify-between gap-3"><dt className="text-fg-mute">{FEATURE_LABELS[k]}</dt><dd className="text-right font-medium">{show(k, r.customer[k])}</dd></div>)}
                  </dl>
                </div>
              ))}
            </div>
          </section>
        </Item>
      </Stagger>
    </PageTransition>
  )
}
