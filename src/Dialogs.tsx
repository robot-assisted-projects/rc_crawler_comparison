import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Download, Plus } from 'lucide-react'
import {
  brands,
  catalog,
  crawlers,
  compareLimit,
  display,
  filtered,
  emptyFilters,
  groups,
  matches,
  scales,
  type Crawler,
  type Filters,
  type Spec,
  type Units,
} from './catalog'
import { Dialog, CheckBox, ProductImage, Notes, Sources, Save, SearchField, UnitSwitch } from './ui'

export const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((v) => value !== v) : [...values, value]
type Close = { onClose: () => void }
type UnitProps = { units: Units; change: (units: Units) => void }

export function FilterDialog({
  filters,
  items,
  onClose,
  onApply,
}: Close & {
  filters: Filters
  items: Crawler[]
  onApply: (filters: Filters) => void
}) {
  const [draft, setDraft] = useState(filters)
  const count = items.filter((c) => filtered(c, draft)).length
  const invalid =
    Number(draft.min) < 0 ||
    Number(draft.max) < 0 ||
    (draft.max !== '' && Number(draft.min) > Number(draft.max))
  function checkbox(key: 'brands' | 'formats', value: string, label = value) {
    const selected = draft[key].includes(value)
    return (
      <button
        role="checkbox"
        key={value}
        aria-checked={selected}
        onClick={() => setDraft({ ...draft, [key]: toggle(draft[key], value) })}
      >
        <CheckBox active={selected} />
        {label}
      </button>
    )
  }
  return (
    <Dialog
      title="Filters"
      variant="filters"
      onClose={onClose}
      footer={
        <>
          <button className="link" onClick={() => setDraft(emptyFilters)}>
            Reset filters
          </button>
          <button
            className="primary"
            disabled={invalid}
            onClick={() => {
              onApply(draft)
              onClose()
            }}
          >
            Show {count} {count === 1 ? 'crawler' : 'crawlers'}
          </button>
        </>
      }
    >
      <h3>Brand</h3>
      <div className="options">{brands.map((b) => checkbox('brands', b))}</div>
      <h3>Price (USD)</h3>
      <div className="range">
        {(['min', 'max'] as const).map((key) => (
          <label key={key}>
            $
            <input
              type="number"
              min="0"
              placeholder={key === 'min' ? 'Min' : 'Max'}
              aria-label={key === 'min' ? 'Minimum price' : 'Maximum price'}
              value={draft[key]}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {invalid && <p role="alert">Enter a valid price range.</p>}
      <h3>Build type</h3>
      <div className="options">
        {checkbox('formats', 'RTR', 'Ready to run')}
        {checkbox('formats', 'DIY', 'DIY build')}
      </div>
    </Dialog>
  )
}

export function DetailsDialog({
  item,
  saved,
  selected,
  units,
  change,
  onClose,
  onSelect,
  onSave,
}: Close &
  UnitProps & {
    item: Crawler
    saved: boolean
    selected: string[]
    onSave: () => void
    onSelect: () => void
  }) {
  const checked = selected.includes(item.id)
  const full = !checked && selected.length >= compareLimit
  return (
    <Dialog
      title={item.brand + ' ' + item.model}
      variant="details"
      onClose={onClose}
      footer={
        <>
          <Save item={item} saved={saved} onToggle={onSave} />
          <button className="primary" onClick={onSelect} disabled={full}>
            {full ? (
              'Comparison full'
            ) : checked ? (
              'Remove from compare'
            ) : (
              <>
                <Plus size={17} /> Add to compare
              </>
            )}
          </button>
        </>
      }
    >
      <div className="detail-image">
        <ProductImage item={item} />
      </div>
      <div className="row spread">
        <span className="brand">
          {['1:' + item.scale, item.format, item.body].filter(Boolean).join('  ·  ')}
        </span>
        {(item.price != null || item.localPrice) && <strong>{display(item, 'price')}</strong>}
      </div>
      <p className="summary">{item.summary}</p>
      {item.variants && (
        <details className="series">
          <summary>View all {item.variants.length} series variants</summary>
          {item.variants.map((v) => (
            <a href={v.url} target="_blank" rel="noopener noreferrer" key={v.code}>
              <strong>{v.code}</strong>
              {v.body}
              <ArrowUpRight size={14} />
            </a>
          ))}
        </details>
      )}
      {groups.map((group) => {
        if (group.title === 'Overview') return null
        const rows = Object.entries(group.specs) as [Spec, string][]
        if (!rows.some(([field]) => item[field] != null)) return null
        return (
          <section key={group.title} className="section">
            <div className="row spread">
              <h3>{group.title}</h3>
              {group.title === 'Dimensions' && <UnitSwitch units={units} change={change} />}
            </div>
            <dl className="details-list">
              {rows.map(([field, label]) => (
                <div key={field}>
                  <dt>{label}</dt>
                  <dd>{display(item, field, units)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )
      })}
      <section className="section">
        <h3>Research notes</h3>
        <Notes item={item} />
      </section>
      <section className="section">
        <h3>Sources</h3>
        <Sources item={item} />
      </section>
    </Dialog>
  )
}

export function PickDialog({
  selected,
  onClose,
  onApply,
}: Close & {
  selected: string[]
  onApply: (ids: string[]) => void
}) {
  const [draft, setDraft] = useState(selected)
  const [query, setQuery] = useState('')
  const match = crawlers.filter((c) => matches(c, query))
  return (
    <Dialog
      onClose={onClose}
      title="Choose crawlers"
      variant="pick"
      footer={
        <>
          <span>
            {draft.length} of {compareLimit} selected
          </span>
          <button className="primary" disabled={draft.length < 2} onClick={() => onApply(draft)}>
            Compare <ArrowRight size={16} />
          </button>
        </>
      }
    >
      <div className="pick-search">
        <SearchField value={query} onChange={setQuery} placeholder="Search by model or brand" />
      </div>
      {match.map((item) => {
        const active = draft.includes(item.id)
        return (
          <button
            className="picker-row"
            key={item.id}
            aria-pressed={active}
            onClick={() => setDraft(toggle(draft, item.id))}
            disabled={!active && draft.length >= compareLimit}
          >
            <span className="thumb">
              <ProductImage item={item} />
            </span>
            <span>
              <span className="brand">
                {item.brand} · 1:{item.scale}
              </span>
              {item.model}
            </span>
            <CheckBox active={active} />
          </button>
        )
      })}
      {!match.length && <p>No matching crawlers</p>}
    </Dialog>
  )
}

export function Guide({ onClose, units, change }: Close & UnitProps) {
  return (
    <Dialog title="Scale guide" onClose={onClose} variant="guide">
      <p>
        The second number tells you how much smaller the model is than a full-size vehicle. For the same
        vehicle, 1:18 is larger than 1:43.
      </p>
      <div className="row spread">
        <h3>Actual model lengths</h3>
        <UnitSwitch units={units} change={change} />
      </div>
      <div className="scale-chart">
        {scales.map((scale) => {
          const list = crawlers.filter((c) => c.scale === scale && c.length)
          if (!list.length) return null
          const shortest = list.reduce((a, b) => (a.length! < b.length! ? a : b))
          const longest = list.reduce((a, b) => (a.length! > b.length! ? a : b))
          const maxLength = Math.max(...crawlers.map((c) => c.length ?? 0))
          return (
            <div key={scale}>
              <strong>1:{scale}</strong>
              <span>
                <i style={{ width: (longest.length! / maxLength) * 100 + '%' }}>
                  <b style={{ width: (shortest.length! / longest.length!) * 100 + '%' }} />
                </i>
              </span>
              {shortest.length !== longest.length &&
                display(shortest, 'length', units).split(' ')[0] + '–'}
              {display(longest, 'length', units)}
            </div>
          )
        })}
      </div>
      <p>
        These ranges use published lengths in this catalog. Body shape and bumper overhang can change the
        overall size even at the same scale.
      </p>
      <h3>Choosing a scale</h3>
      <p>
        <b>1:43</b> fits a desk course. Small tires make even a book edge a sizable obstacle.
      </p>
      <p>
        <b>1:36</b> suits a compact home course. Its footprint can overlap with a larger 1:43 vehicle, so
        compare actual lengths.
      </p>
      <p>
        <b>1:24</b> works for indoor obstacles and small outdoor rock gardens. Check the wheelbase if you
        plan to swap bodies.
      </p>
      <p>
        <b>1:18</b> needs more space to turn. Its larger tires can tackle bigger steps, but long
        overhangs can catch on steep approaches.
      </p>
    </Dialog>
  )
}

export function About({ onClose }: Close) {
  const checked = new Date(catalog.metadata.checked + 'T00:00:00Z').toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return (
    <Dialog title="About Crawlbase" onClose={onClose} variant="guide">
      <p>
        Crawlbase is a comparison catalog for small-scale RC crawlers. Open any model to see its
        specifications, sources and notes on conflicting listings.
      </p>
      <h3>What to compare</h3>
      <p>
        <b>Wheelbase</b> is the distance between axle centers. A shorter wheelbase can help a crawler
        clear a ridge. A longer one can add stability on a steep climb.
      </p>
      <p>
        <b>Ground clearance</b> depends on where it’s measured. Check each model’s notes before comparing
        chassis clearance with axle clearance.
      </p>
      <p>
        <b>Weight</b> varies with the battery. When the source says whether the battery was installed,
        we include that detail in the specs and comparison table.
      </p>
      <p>
        <b>Run times</b> are advertised figures. Terrain, throttle and lighting all affect battery life.
      </p>
      <h3>Reading the data</h3>
      <p>
        Specs come from manufacturers, sellers and project builders. A dash means the value is
        unavailable. Prices are listing snapshots and may include sold-out models. Price filters and
        sorting use US dollar listings only. DIY costs depend on the parts you choose.
      </p>
      <p>
        RTR means ready to run. Check the individual listing for included batteries, chargers and radio
        gear.
      </p>
      <p>Data checked {checked}.</p>
      <p>
        Product images come from the linked sources. Photos are sized to fit the catalog. Use the scale
        guide for relative sizes.
      </p>
      <a
        className="secondary download"
        href={
          'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(catalog, null, 2))
        }
        download="crawlbase.json"
      >
        <Download size={16} />
        Download catalog data (JSON)
      </a>
    </Dialog>
  )
}
