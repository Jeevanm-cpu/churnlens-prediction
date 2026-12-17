import { useState } from 'react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import FilterBar, { DEFAULT_FILTERS } from '../components/FilterBar'
import { ChartCard } from '../components/ChartCard'
import { ChurnByCategoryChart, ChurnDonut, MonthlyChargesChart, ProbabilityChart, RiskDonut, TenureChart } from '../components/charts'
import SourceBanner, { DatasetMissing } from '../components/AnalyticsShell'
import { EmptyState, ErrorState, PageSkeleton } from '../components/States'
import { useAnalytics } from '../hooks/useAnalytics'

export default function Analytics() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const { data, error, loading, reload } = useAnalytics(filters)
  return (
    <PageTransition>
      <PageHeader title="Customer analytics" description="Explore who churns and what the model makes of them. Every chart is computed from the supplied dataset and the saved model." />
      {loading && !data ? <PageSkeleton cards={0} /> : error && !data ? <ErrorState error={error} onRetry={reload} /> : data && !data.available ? <DatasetMissing message={data.message} /> : (
        <Stagger className="space-y-5">
          <Item><FilterBar filters={filters} onChange={setFilters} options={data.filter_options} /></Item>
          <Item><SourceBanner source={data.source} /></Item>
          {data.empty ? <Item><div className="panel"><EmptyState title="No customers match these filters">Widen the tenure range or reset a filter.</EmptyState></div></Item> : (
            <Item className="grid gap-5 xl:grid-cols-2">
              <ChartCard title="Churn vs non-churn" subtitle="Actual outcomes in the dataset" height={300}><ChurnDonut data={data.churn_distribution} /></ChartCard>
              <ChartCard title="Predicted risk bands" subtitle="Low under 30%, Medium 30-60%, High 60% and above (presentation thresholds)" height={300}><RiskDonut data={data.risk_distribution} /></ChartCard>
              <ChartCard title="Churn by contract type" subtitle="Counts and churn rate"><ChurnByCategoryChart data={data.contract} /></ChartCard>
              <ChartCard title="Churn by tenure" subtitle="Months with the company"><TenureChart data={data.tenure} /></ChartCard>
              <ChartCard title="Churn by internet service" subtitle="Counts and churn rate"><ChurnByCategoryChart data={data.internet_service} /></ChartCard>
              <ChartCard title="Churn by payment method" subtitle="Counts and churn rate"><ChurnByCategoryChart data={data.payment_method} /></ChartCard>
              <ChartCard title="Monthly charges distribution" subtitle="Customers per $10 bill band"><MonthlyChargesChart data={data.monthly_charges} /></ChartCard>
              <ChartCard title="Churn probability distribution" subtitle="Model output, coloured by actual outcome"><ProbabilityChart data={data.probability_distribution} /></ChartCard>
            </Item>
          )}
          <Item><p className="text-xs leading-relaxed text-fg-mute">{data?.source?.note}</p></Item>
        </Stagger>
      )}
    </PageTransition>
  )
}
