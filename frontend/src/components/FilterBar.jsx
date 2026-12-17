import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Select, Segmented } from './Controls'

export const DEFAULT_FILTERS = { contract: 'All', internet_service: 'All', payment_method: 'All', gender: 'All', scope: 'all', tenure_min: 0, tenure_max: 72 }

export default function FilterBar({ filters, onChange, options }) {
  const set = (k) => (v) => onChange({ ...filters, [k]: v })
  const dirty = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS)
  const opt = options || {}
  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-fg"><SlidersHorizontal size={16} className="text-electric" /> Filters</div>
        <button className="btn-ghost !px-3 !py-1.5 text-xs" disabled={!dirty} onClick={() => onChange(DEFAULT_FILTERS)}><RotateCcw size={13} /> Reset</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div><label className="label !text-xs">Contract</label><Select value={filters.contract} onChange={set('contract')} options={opt.contract || []} allLabel="All contracts" /></div>
        <div><label className="label !text-xs">Internet service</label><Select value={filters.internet_service} onChange={set('internet_service')} options={opt.internet_service || []} allLabel="All services" /></div>
        <div><label className="label !text-xs">Payment method</label><Select value={filters.payment_method} onChange={set('payment_method')} options={opt.payment_method || []} allLabel="All methods" /></div>
        <div><label className="label !text-xs">Gender</label><Select value={filters.gender} onChange={set('gender')} options={opt.gender || []} allLabel="All" /></div>
        <div>
          <label className="label !text-xs">Tenure: {filters.tenure_min}-{filters.tenure_max} months</label>
          <div className="flex items-center gap-2">
            <input type="range" min="0" max="72" value={filters.tenure_min} aria-label="Minimum tenure" className="h-1.5 w-full accent-electric"
              onChange={(e) => onChange({ ...filters, tenure_min: Math.min(+e.target.value, filters.tenure_max) })} />
            <input type="range" min="0" max="72" value={filters.tenure_max} aria-label="Maximum tenure" className="h-1.5 w-full accent-violet"
              onChange={(e) => onChange({ ...filters, tenure_max: Math.max(+e.target.value, filters.tenure_min) })} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Segmented name="Data scope" value={filters.scope} onChange={set('scope')} options={[{ value: 'all', label: 'All 7,043 customers' }, { value: 'test', label: 'Held-out test set (1,057)' }]} />
        <span className="text-xs text-fg-mute">The test set is the 15% of records the model never saw during training.</span>
      </div>
    </div>
  )
}
