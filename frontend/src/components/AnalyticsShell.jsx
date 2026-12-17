import { DataBadge, Notice } from './Badges'
import { num } from '../lib/format'

/** Shared "this is real data" banner shown above every analytics view. */
export default function SourceBanner({ source }) {
  if (!source) return null
  const filters = Object.entries(source.active_filters || {})
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-mute">
      <DataBadge>Real data: {source.file}</DataBadge>
      <span>Showing {num(source.rows_in_view)} of {num(source.dataset_rows)} customers</span>
      {filters.map(([k, v]) => <span key={k} className="rounded-full bg-ink-700/60 px-2 py-0.5 text-fg-soft">{String(v)}</span>)}
    </div>
  )
}

export function DatasetMissing({ message }) {
  return (
    <Notice tone="warn">
      <b>Dataset analytics are unavailable.</b> {message} Prediction still works. Nothing here is shown as a placeholder, so these charts stay empty until the CSV is available.
    </Notice>
  )
}
