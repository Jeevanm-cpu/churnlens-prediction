import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CreditCard, Loader2, Puzzle, RotateCcw, Sparkles, User, UserCog, Wifi } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import { ChoiceCards, Field, Segmented } from '../components/Controls'
import { Notice } from '../components/Badges'
import { api } from '../services/api'
import { getSessionId } from '../hooks/useSessionId'
import { usePrediction } from '../hooks/PredictionContext'
import { ADDON_FIELDS, CONTRACTS, DEFAULT_CUSTOMER, FEATURE_LABELS, INTERNET, PAYMENTS, STARTERS } from '../lib/constants'
import { money } from '../lib/format'

const NO_NET = 'No internet service'
const YN = [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }]

function Section({ icon: Icon, title, description, children }) {
  return (
    <Item>
      <section className="panel p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-electric/25 to-violet/20 text-cyan"><Icon size={19} /></span>
          <div><h2 className="text-lg font-semibold">{title}</h2><p className="text-[13px] text-fg-mute">{description}</p></div>
        </div>
        {children}
      </section>
    </Item>
  )
}

function validate(v) {
  const e = {}
  const n = (k, lo, hi, int) => {
    const x = Number(v[k])
    if (v[k] === '' || Number.isNaN(x)) e[k] = `${FEATURE_LABELS[k]} is required.`
    else if (int && !Number.isInteger(x)) e[k] = 'Use a whole number of months.'
    else if (x < lo || x > hi) e[k] = `Enter a value between ${lo} and ${hi}.`
  }
  n('tenure', 0, 72, true); n('MonthlyCharges', 0, 500); n('TotalCharges', 0, 100000)
  return e
}

export default function Predict() {
  const navigate = useNavigate()
  const { setResult } = usePrediction()
  const [values, setValues] = useState(DEFAULT_CUSTOMER)
  const [autoTotal, setAutoTotal] = useState(true)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [save, setSave] = useState(true)

  const noInternet = values.InternetService === 'No'
  const noPhone = values.PhoneService === 'No'

  const update = (patch) => {
    setValues((prev) => {
      let next = { ...prev, ...patch }
      if ('PhoneService' in patch) next.MultipleLines = patch.PhoneService === 'No' ? 'No phone service' : prev.MultipleLines === 'No phone service' ? 'No' : prev.MultipleLines
      if ('InternetService' in patch) {
        ADDON_FIELDS.forEach((f) => { next[f] = patch.InternetService === 'No' ? NO_NET : prev[f] === NO_NET ? 'No' : prev[f] })
      }
      if (autoTotal && ('tenure' in patch || 'MonthlyCharges' in patch)) {
        const t = Number(next.tenure), m = Number(next.MonthlyCharges)
        if (!Number.isNaN(t) && !Number.isNaN(m)) next.TotalCharges = Math.round(t * m * 100) / 100
      }
      return next
    })
    setErrors((e) => { const c = { ...e }; Object.keys(patch).forEach((k) => delete c[k]); return c })
  }

  const loadStarter = (s) => { setValues(s.values); setAutoTotal(false); setErrors({}); setApiError(null) }
  const reset = () => { setValues(DEFAULT_CUSTOMER); setAutoTotal(true); setErrors({}); setApiError(null) }

  const submit = async (ev) => {
    ev.preventDefault()
    const clientErrors = validate(values)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length) return
    setBusy(true); setApiError(null)
    const payload = { ...values, SeniorCitizen: Number(values.SeniorCitizen), tenure: Number(values.tenure), MonthlyCharges: Number(values.MonthlyCharges), TotalCharges: Number(values.TotalCharges) }
    try {
      const res = await api.predict(payload, { save, sessionId: getSessionId() })
      setResult(res)
      navigate('/results') // leave `busy` on: the page is unmounting, no further state updates
      return
    } catch (err) {
      const fieldErrors = {}
      ;(err.details || []).forEach((d) => { if (d.field) fieldErrors[d.field] = d.message })
      setErrors(fieldErrors)
      setApiError(err)
    }
    setBusy(false)
  }

  const summary = useMemo(() => [
    ['Contract', values.Contract], ['Tenure', `${values.tenure || 0} months`], ['Internet', values.InternetService === 'No' ? 'None' : values.InternetService],
    ['Monthly', money(Number(values.MonthlyCharges) || 0)], ['Payment', values.PaymentMethod.replace(' (automatic)', ' (auto)')],
  ], [values])

  return (
    <PageTransition>
      <PageHeader title="Predict churn" description="Describe one customer using the 19 inputs the model was trained on. The saved preprocessing pipeline and the trained network do the rest." />
      <form onSubmit={submit} noValidate className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Stagger className="space-y-5">
          <Section icon={User} title="Personal information" description="Who the customer is">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Gender"><Segmented name="Gender" value={values.gender} onChange={(v) => update({ gender: v })} options={['Female', 'Male']} /></Field>
              <Field label="Senior citizen"><Segmented name="Senior citizen" value={values.SeniorCitizen} onChange={(v) => update({ SeniorCitizen: v })} options={[{ value: 0, label: 'No' }, { value: 1, label: 'Yes' }]} /></Field>
              <Field label="Has a partner"><Segmented name="Partner" value={values.Partner} onChange={(v) => update({ Partner: v })} options={YN} /></Field>
              <Field label="Has dependents"><Segmented name="Dependents" value={values.Dependents} onChange={(v) => update({ Dependents: v })} options={YN} /></Field>
            </div>
          </Section>

          <Section icon={UserCog} title="Account information" description="How long they have stayed and what they committed to">
            <div className="space-y-5">
              <Field label={`Tenure: ${values.tenure === '' ? '-' : values.tenure} months`} error={errors.tenure} hint="Trained on 0 to 72 months.">
                <div className="flex items-center gap-4">
                  <input type="range" min="0" max="72" value={Number(values.tenure) || 0} onChange={(e) => update({ tenure: Number(e.target.value) })} aria-label="Tenure slider" className="h-1.5 w-full accent-electric" />
                  <input id="tenure" type="number" min="0" max="72" value={values.tenure} onChange={(e) => update({ tenure: e.target.value === '' ? '' : Number(e.target.value) })} className="input !w-24 tnum" aria-label="Tenure in months" />
                </div>
              </Field>
              <Field label="Contract" error={errors.Contract}>
                <ChoiceCards name="Contract" value={values.Contract} onChange={(v) => update({ Contract: v })}
                  options={CONTRACTS.map((c) => ({ value: c, label: c, hint: { 'Month-to-month': 'No commitment', 'One year': '12-month term', 'Two year': '24-month term' }[c] }))} />
              </Field>
            </div>
          </Section>

          <Section icon={Wifi} title="Internet and phone services" description="Core connectivity. Related add-ons adjust automatically.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Phone service"><Segmented name="Phone service" value={values.PhoneService} onChange={(v) => update({ PhoneService: v })} options={YN} /></Field>
              <Field label="Multiple lines" hint={noPhone ? 'Not applicable without phone service.' : undefined}>
                <Segmented name="Multiple lines" disabled={noPhone} value={values.MultipleLines} onChange={(v) => update({ MultipleLines: v })}
                  options={noPhone ? [{ value: 'No phone service', label: 'No phone service' }] : YN} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Internet service" error={errors.InternetService}>
                  <ChoiceCards name="Internet service" columns="sm:grid-cols-3" value={values.InternetService} onChange={(v) => update({ InternetService: v })}
                    options={INTERNET.map((c) => ({ value: c, label: c === 'No' ? 'No internet' : c, hint: { DSL: 'Copper broadband', 'Fiber optic': 'High-speed fiber', No: 'Phone-only account' }[c] }))} />
                </Field>
              </div>
            </div>
          </Section>

          <Section icon={Puzzle} title="Additional services" description={noInternet ? 'Unavailable: this customer has no internet service.' : 'Optional extras on top of internet service'}>
            <div className="grid gap-5 sm:grid-cols-2">
              {ADDON_FIELDS.map((f) => (
                <Field key={f} label={FEATURE_LABELS[f]} error={errors[f]}>
                  <Segmented name={FEATURE_LABELS[f]} disabled={noInternet} value={values[f]} onChange={(v) => update({ [f]: v })}
                    options={noInternet ? [{ value: NO_NET, label: 'No internet service' }] : YN} />
                </Field>
              ))}
            </div>
          </Section>

          <Section icon={CreditCard} title="Billing and payment" description="How and how much they pay">
            <div className="space-y-5">
              <Field label="Payment method" error={errors.PaymentMethod}>
                <ChoiceCards name="Payment method" columns="sm:grid-cols-2" value={values.PaymentMethod} onChange={(v) => update({ PaymentMethod: v })}
                  options={PAYMENTS.map((p) => ({ value: p, label: p }))} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-3">
                <Field label="Paperless billing"><Segmented name="Paperless billing" value={values.PaperlessBilling} onChange={(v) => update({ PaperlessBilling: v })} options={YN} /></Field>
                <Field label="Monthly charges ($)" htmlFor="monthly" error={errors.MonthlyCharges}>
                  <input id="monthly" type="number" step="0.01" min="0" className="input tnum" value={values.MonthlyCharges} onChange={(e) => update({ MonthlyCharges: e.target.value === '' ? '' : Number(e.target.value) })} />
                </Field>
                <Field label="Total charges ($)" htmlFor="total" error={errors.TotalCharges}
                  hint={autoTotal ? 'Estimated as tenure x monthly. Edit to override.' : <button type="button" className="text-electric hover:underline" onClick={() => { setAutoTotal(true); setValues((v) => ({ ...v, TotalCharges: Math.round(Number(v.tenure) * Number(v.MonthlyCharges) * 100) / 100 })) }}>Estimate from tenure x monthly</button>}>
                  <input id="total" type="number" step="0.01" min="0" className="input tnum" value={values.TotalCharges}
                    onChange={(e) => { setAutoTotal(false); update({ TotalCharges: e.target.value === '' ? '' : Number(e.target.value) }) }} />
                </Field>
              </div>
            </div>
          </Section>
        </Stagger>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="glass space-y-5 p-5">
            <div>
              <h3 className="text-base font-semibold">Customer snapshot</h3>
              <dl className="mt-3 space-y-2 text-sm">
                {summary.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><dt className="text-fg-mute">{k}</dt><dd className="text-right font-medium text-fg">{v}</dd></div>
                ))}
              </dl>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-fg-soft"><Sparkles size={14} className="text-violet" /> Starter profiles</div>
              <div className="space-y-2">
                {STARTERS.map((s) => (
                  <button key={s.id} type="button" onClick={() => loadStarter(s)} className="w-full rounded-xl border border-ink-700 bg-ink-900/60 px-3 py-2 text-left transition-colors hover:border-electric/50">
                    <div className="text-sm font-medium">{s.title}</div><div className="text-xs text-fg-mute">{s.hint}</div>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-fg-mute">These only fill the form. The model computes every result.</p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-fg-soft">
              <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="mt-0.5 h-4 w-4 accent-electric" />
              <span>Save to history<br /><span className="text-xs text-fg-mute">Stores only the result, contract, tenure and monthly charge.</span></span>
            </label>

            <AnimatePresence>
              {(apiError || Object.keys(errors).length > 0) && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} role="alert">
                  <Notice tone="warn">
                    {apiError ? apiError.message : 'Fix the highlighted fields to continue.'}
                    {apiError?.details?.filter((d) => !d.field).map((d, i) => <div key={i} className="mt-1">{d.message}</div>)}
                  </Notice>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-2">
              <button type="submit" disabled={busy} className="btn-primary flex-1 !py-3">
                {busy ? <><Loader2 size={17} className="animate-spin" /> Running model</> : 'Predict churn'}
              </button>
              <button type="button" onClick={reset} className="btn-ghost" aria-label="Reset form" title="Reset form"><RotateCcw size={16} /></button>
            </div>
          </div>
        </aside>
      </form>
    </PageTransition>
  )
}
