import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertOctagon, ArrowRight, BrainCircuit, CheckCircle2, Percent, TrendingDown, Users, Clock } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import KpiCard from '../components/KpiCard'
import FilterBar, { DEFAULT_FILTERS } from '../components/FilterBar'
import { ChartCard } from '../components/ChartCard'
import { ChurnByCategoryChart, ChurnDistributionChart, MonthlyChargesChart, TenureChart } from '../components/charts'
import SourceBanner, { DatasetMissing } from '../components/AnalyticsShell'
import { EmptyState, ErrorState, PageSkeleton } from '../components/States'
import { PredictionBadge, RiskBadge } from '../components/Badges'
import AnimatedNumber from '../components/AnimatedNumber'
import { useAnalytics } from '../hooks/useAnalytics'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import { pct, timeAgo } from '../lib/format'

function ModelStrip() {
  const { data } = useAsync((s) => api.performance(s), [])
  const m = data?.evaluation?.improved
  if (!m) return null
  const items = [['Accuracy', m.accuracy], ['Precision', m.precision], ['Recall', m.recall], ['F1-score', m.f1]]
  return (
    <div className="panel flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
      <div className="lg:w-64">
        <h3 className="text-base font-semibold">Model performance</h3>
        <p className="mt-0.5 text-[13px] text-fg-mute">Improved DNN on {data.evaluation.test_records.toLocaleString()} held-out test records</p>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-ink-700/70 bg-ink-900/50 px-4 py-3">
            <div className="text-xs text-fg-mute">{k}</div>
            <div className="mt-1 font-display text-2xl font-semibold"><AnimatedNumber value={v * 100} decimals={2} suffix="%" /></div>
          </div>
        ))}
      </div>
      <Link to="/performance" className="btn-ghost shrink-0">Details <ArrowRight size={15} /></Link>
    </div>
  )
}

function RecentActivity() {
  const { data, error, loading } = useAsync((s) => api.history({ limit: 5 }, s), [])
  return (
    <section className="panel p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold">Recent prediction activity</h3>
          <p className="mt-0.5 text-[13px] text-fg-mute">Latest predictions saved from the Predict page</p>
        </div>
        <Link to="/history" className="text-sm font-medium text-electric hover:underline">View all</Link>
      </div>
      {loading && !data ? <div className="h-24 animate-pulse rounded-xl bg-ink-700/30" />
        : error ? <p className="text-sm text-rose-300">{error.message}</p>
        : data.items.length === 0 ? (
          <EmptyState icon={BrainCircuit} title="No predictions yet" action={<Link to="/predict" className="btn-primary mt-1">Predict a customer</Link>}>
            Run a prediction and it appears here.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-ink-700/60">
            {data.items.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-700/50 text-fg-mute"><Clock size={16} /></span>
                  <div>
                    <div className="text-sm font-medium">{r.id} <span className="text-fg-mute">- {r.contract}, {r.tenure} mo</span></div>
                    <div className="text-xs text-fg-mute">{timeAgo(r.created_at)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tnum text-sm font-semibold">{pct(r.churn_probability)}</span>
                  <PredictionBadge prediction={r.prediction} /><RiskBadge risk={r.risk_category} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}

export default function Overview() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const { data, error, loading, reload } = useAnalytics(filters)
  const k = data?.kpis

  return (
    <PageTransition>
      <PageHeader
        title="Overview"
        description="A live read of the IBM Telco customer base, scored by the trained deep neural network."
        actions={<Link to="/predict" className="btn-primary"><BrainCircuit size={16} /> Predict a customer</Link>}
      />
      {loading && !data ? <PageSkeleton /> : error && !data ? <ErrorState error={error} onRetry={reload} /> : data && !data.available ? (
        <div className="space-y-4"><DatasetMissing message={data.message} /><ModelStrip /><RecentActivity /></div>
      ) : (
        <Stagger className="space-y-5">
          <Item><FilterBar filters={filters} onChange={setFilters} options={data.filter_options} /></Item>
          <Item><SourceBanner source={data.source} /></Item>
          {data.empty ? (
            <Item><div className="panel"><EmptyState title="No customers match these filters">Widen the tenure range or reset a filter.</EmptyState></div></Item>
          ) : (
            <>
              <Item className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
                <KpiCard icon={Users} label="Total customers" value={k.total_customers} hint={`${pct(k.actual_churn_rate)} actually churned`} color="#4C7DFF" />
                <KpiCard icon={TrendingDown} label="Predicted churners" value={k.predicted_churners} hint="Probability at or above 0.5" color="#FB7185" />
                <KpiCard icon={CheckCircle2} label="Predicted non-churners" value={k.predicted_non_churners} hint="Probability below 0.5" color="#22D3EE" />
                <KpiCard icon={Percent} label="Avg. churn probability" value={k.avg_churn_probability * 100} decimals={1} suffix="%" hint="Mean sigmoid output" color="#8B5CF6" />
                <KpiCard icon={AlertOctagon} label="High-risk customers" value={k.high_risk_customers} hint="Probability 60% or more" color="#F43F5E" />
              </Item>
              <Item><ModelStrip /></Item>
              <Item className="grid gap-5 xl:grid-cols-2">
                <ChartCard title="Churn distribution" subtitle="Actual outcomes in the CSV versus the model's classification at 0.5"><ChurnDistributionChart data={data.churn_distribution} /></ChartCard>
                <ChartCard title="Contract distribution" subtitle="Customers per contract type, with actual churn rate"><ChurnByCategoryChart data={data.contract} /></ChartCard>
                <ChartCard title="Monthly charges analysis" subtitle="Customers by monthly bill, split by actual churn"><MonthlyChargesChart data={data.monthly_charges} /></ChartCard>
                <ChartCard title="Tenure analysis" subtitle="Actual churn rate and the model's average probability by tenure"><TenureChart data={data.tenure} /></ChartCard>
              </Item>
              <Item><p className="text-xs leading-relaxed text-fg-mute">{data.source.note}</p></Item>
            </>
          )}
          <Item><RecentActivity /></Item>
        </Stagger>
      )}
    </PageTransition>
  )
}
