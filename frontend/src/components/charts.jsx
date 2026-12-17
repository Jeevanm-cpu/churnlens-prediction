import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { C, RISK_COLOR } from '../lib/colors'
import { ChartTip, axisProps, gridProps, legendStyle } from './ChartCard'
import { pct } from '../lib/format'

const short = (s) => s.replace(' (automatic)', '').replace('Month-to-month', 'Month-to-month')
const anim = { isAnimationActive: true, animationDuration: 900, animationEasing: 'ease-out' }

export function ChurnDistributionChart({ data }) {
  const rows = data.map((d) => ({ label: d.label, Actual: d.actual, Predicted: d.predicted }))
  return (
    <ResponsiveContainer>
      <BarChart data={rows} barGap={6} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
        <Bar dataKey="Actual" fill={C.actual} radius={[8, 8, 0, 0]} {...anim} />
        <Bar dataKey="Predicted" fill={C.predicted} radius={[8, 8, 0, 0]} {...anim} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ChurnDonut({ data }) {
  const rows = data.map((d) => ({ name: d.label, value: d.actual }))
  const total = rows.reduce((a, r) => a + r.value, 0)
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={rows} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={3} stroke="none" {...anim}>
          {rows.map((r) => <Cell key={r.name} fill={r.name === 'Churn' ? C.churn : C.stay} />)}
        </Pie>
        <Tooltip content={<ChartTip fmt={(v) => `${v.toLocaleString()} (${pct(v / total)})`} />} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
      </PieChart>
    </ResponsiveContainer>
  )
}

/** Stacked churn / no-churn counts per category with the churn rate as a line. */
export function ChurnByCategoryChart({ data }) {
  const rows = data.map((d) => ({ name: short(d.category), 'No churn': d.total - d.actual_churn, Churn: d.actual_churn, rate: d.actual_churn_rate, total: d.total }))
  return (
    <ResponsiveContainer>
      <ComposedChart data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} interval={0} />
        <YAxis yAxisId="l" {...axisProps} />
        <YAxis yAxisId="r" orientation="right" {...axisProps} tickFormatter={(v) => `${Math.round(v * 100)}%`} domain={[0, 'auto']} />
        <Tooltip content={<ChartTip fmt={(v, p) => (p.dataKey === 'rate' ? pct(v) : Number(v).toLocaleString())} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
        <Bar yAxisId="l" dataKey="No churn" stackId="a" fill={C.stay} {...anim} />
        <Bar yAxisId="l" dataKey="Churn" stackId="a" fill={C.churn} radius={[6, 6, 0, 0]} {...anim} />
        <Line yAxisId="r" dataKey="rate" name="Churn rate" stroke="#FBBF24" strokeWidth={2.5} dot={{ r: 4, fill: '#FBBF24', strokeWidth: 0 }} {...anim} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export function TenureChart({ data }) {
  const rows = data.map((d) => ({ name: `${d.category} mo`, 'Actual churn rate': d.actual_churn_rate, 'Model avg. probability': d.avg_probability }))
  return (
    <ResponsiveContainer>
      <ComposedChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} />
        <YAxis {...axisProps} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
        <Tooltip content={<ChartTip fmt={(v) => pct(v)} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
        <Bar dataKey="Actual churn rate" fill={C.actual} radius={[8, 8, 0, 0]} {...anim} />
        <Line dataKey="Model avg. probability" stroke={C.predicted} strokeWidth={2.5} dot={{ r: 4, fill: C.predicted, strokeWidth: 0 }} {...anim} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

function Histogram({ data, xKey }) {
  const rows = data.map((d) => ({ name: d[xKey], 'No churn': d.no_churn, Churn: d.churn }))
  return (
    <ResponsiveContainer>
      <BarChart data={rows} barCategoryGap={2} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} interval="preserveStartEnd" minTickGap={8} />
        <YAxis {...axisProps} />
        <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
        <Bar dataKey="No churn" stackId="a" fill={C.stay} {...anim} />
        <Bar dataKey="Churn" stackId="a" fill={C.churn} radius={[4, 4, 0, 0]} {...anim} />
      </BarChart>
    </ResponsiveContainer>
  )
}
export const MonthlyChargesChart = ({ data }) => <Histogram data={data} xKey="bin" />
export const ProbabilityChart = ({ data }) => <Histogram data={data} xKey="bin" />

export function RiskDonut({ data }) {
  const total = data.reduce((a, r) => a + r.count, 0)
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={data} dataKey="count" nameKey="category" innerRadius="58%" outerRadius="82%" paddingAngle={3} stroke="none" {...anim}>
          {data.map((r) => <Cell key={r.category} fill={RISK_COLOR[r.category]} />)}
        </Pie>
        <Tooltip content={<ChartTip fmt={(v) => `${v.toLocaleString()} (${pct(v / total)})`} />} />
        <Legend wrapperStyle={legendStyle} iconType="circle" />
      </PieChart>
    </ResponsiveContainer>
  )
}
