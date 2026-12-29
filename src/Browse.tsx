import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  LayoutGrid,
  List,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  byId,
  unverified,
  compareLimit,
  crawlers,
  display,
  emptyFilters,
  filtered,
  ratingFields,
  ratings,
  matches,
  scaleGroups,
  scaleGroup,
  inScale,
  sortResults,
  sorts,
  type Crawler,
  type Filters,
  type SortKey,
  type Units,
} from './catalog'
import { CheckBox, ProductImage, Save, SearchField } from './ui'
import { FilterDialog } from './Dialogs'

interface Props {
  scale: string
  brushless: boolean
  setScale: (scale: string, brushless?: boolean) => void
  savedPage: boolean
  saved: string[]
  selected: string[]
  units: Units
  onSave: (item: Crawler) => void
  onSelect: (item: Crawler) => void
  details: (item: Crawler) => void
}

function Card({ item, data }: { item: Crawler; data: Props }) {
  const { selected, onSelect, saved, onSave, details, units } = data
  const checked = selected.includes(item.id)

  return (
    <article className={'card' + (checked ? ' selected' : '')}>
      <div className="image-area">
        <ProductImage item={item} />
        <span className="scale-label">1:{item.scale}</span>
      </div>
      <Save item={item} saved={saved.includes(item.id)} onToggle={() => onSave(item)} />
      <div className="model-info">
        <div className="brand">
          {item.brand}
          {item.motorType === 'Brushless' && <span className="motor-label"> · Brushless</span>}
          {item.format === 'Kit' && ' · Kit'}
          {item.format === 'ARTR' && ' · ARTR'}
        </div>
        <h2>
          <button
            onClick={() => details(item)}
            aria-label={'View specs for ' + item.brand + ' ' + item.model}
          >
            {item.model}
          </button>
        </h2>
      </div>
      {item.price !== null || item.localPrice ? (
        <div className="price">
          {item.localPrice
            ? new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: item.localPrice.currency,
                maximumFractionDigits: 0,
              }).format(item.localPrice.from) + '+'
            : display(item, 'price')}
        </div>
      ) : (
        <div className="price missing">{item.format === 'DIY' ? 'DIY build' : 'Price unknown'}</div>
      )}
      {item.length == null && item.wheelbase == null && item.weight == null ? (
        <p className="alt-info">{item.summary}</p>
      ) : (
        <dl className="specs">
          {(
            [
              ['length', 'Length'],
              ['wheelbase', 'Wheelbase'],
              ['weight', 'Weight'],
            ] as const
          ).map(([field, name]) => (
            <div key={field}>
              <dt>{name}</dt>
              <dd>{display(item, field, units, true)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="card-footer">
        <button
          className="select"
          aria-label={'Compare ' + item.model}
          aria-pressed={checked}
          onClick={() => onSelect(item)}
        >
          <CheckBox active={checked} />
          Compare
        </button>
        <button className="details-link" onClick={() => details(item)}>
          View specs <ArrowRight size={15} />
        </button>
      </div>
    </article>
  )
}

export function Browse(props: Props) {
  const { saved, savedPage, scale, setScale } = props
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('featured')
  const [list, setList] = useState(false)
  const [criteria, setFilters] = useState<Filters>(emptyFilters)
  const filters = props.brushless ? { ...criteria, motorType: 'Brushless' } : criteria
  function apply(next: Filters) {
    const onlyBrushless = !savedPage && next.motorType === 'Brushless'
    setScale(scale, onlyBrushless)
    setFilters(onlyBrushless ? { ...next, motorType: '' } : next)
  }
  const [filterOpen, setFilterOpen] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  function reset() {
    setQuery('')
    setScale('', false)
    setFilters(emptyFilters)
  }
  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        document.querySelector('dialog[open]') ||
        event.target instanceof HTMLInputElement
      )
        return
      event.preventDefault()
      search.current?.focus()
    }
    document.addEventListener('keydown', focus)
    return () => document.removeEventListener('keydown', focus)
  }, [])
  useEffect(() => {
    setQuery('')
    setFilters(emptyFilters)
  }, [savedPage])
  const group = scaleGroup(scale)
  const items = savedPage ? crawlers.filter((c) => saved.includes(c.id)) : crawlers
  const relevant = items.filter((c) => inScale(c.scale, scale) && matches(c, query))
  const results = sortResults(
    relevant.filter((c) => filtered(c, filters)),
    sort,
  )
  const selectedFields = ratingFields.filter((key) => filters[key])
  const active =
    selectedFields.length +
    filters.brands.length +
    filters.formats.length +
    Number(Boolean(filters.min || filters.max))
  const emptySaved = savedPage && !saved.length
  const unresolved = unverified.filter(
    (c) =>
      !savedPage &&
      !selectedFields.length &&
      inScale(c.scale, scale) &&
      (scale || query.trim().length > 1 || filters.brands.includes(c.brand)) &&
      (!filters.brands.length || filters.brands.includes(c.brand)) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) => (c.brand + ' ' + c.model).toLowerCase().includes(word)),
  )

  return (
    <>
      <div className="intro">
        <div>
          <h1>{savedPage ? 'Saved crawlers' : 'RC crawler explorer'}</h1>
          <p>
            {savedPage ? (
              'Your bookmarks are saved on this device.'
            ) : (
              <>
                Browse {items.length} small-scale crawlers and compare up to {compareLimit} side by
                side.
              </>
            )}
          </p>
        </div>
        {!emptySaved && (
          <SearchField
            inputRef={search}
            placeholder="Search by model or brand"
            value={query}
            onChange={setQuery}
            shortcut
          />
        )}
      </div>
      {!emptySaved && (
        <div className="toolbar">
          <div className="scale-tabs" role="group" aria-label="Filter by scale">
            <button className="pill" aria-pressed={!group} onClick={() => setScale('')}>
              All scales
            </button>
            {scaleGroups.map(({ key, label }) => (
              <button
                className="pill"
                aria-pressed={key === group?.key}
                key={key}
                onClick={() => setScale(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="divider" />
          <button
            className={'filter-btn' + (active ? ' has-filters' : '')}
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal size={16} />
            Filters{active > 0 && <span>{active}</span>}
          </button>
          <div className="tools-right">
            <label className="sort">
              <span>Sort by</span> {sorts[sort]} <ChevronDown size={15} />
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
              >
                {Object.entries(sorts).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="divider" />
            <div className="switch views" role="group" aria-label="Catalog view">
              <button
                className="icon"
                aria-label="Grid view"
                title="Grid view"
                aria-pressed={!list}
                onClick={() => setList(false)}
              >
                <LayoutGrid size={17} />
              </button>
              <button
                className="icon"
                aria-label="List view"
                title="List view"
                aria-pressed={list}
                onClick={() => setList(true)}
              >
                <List size={19} />
              </button>
            </div>
          </div>
        </div>
      )}
      {active || scale || query ? (
        <div className="result-count">
          {group && group.scales.length > 1 && (
            <select
              className="exact-scale"
              aria-label="Exact scale"
              value={scale}
              onChange={(e) => setScale(e.target.value)}
            >
              <option value={group.key}>Both scales</option>
              {group.scales.map((n) => (
                <option key={n} value={n}>
                  1:{n} only
                </option>
              ))}
            </select>
          )}
          <span role="status">
            {results.length} {results.length === 1 ? 'crawler' : 'crawlers'}
            {selectedFields.map((key) => (
              <span key={key}>
                {' '}
                · {ratings[key].label} ({filters[key]})
              </span>
            ))}
          </span>
          <button onClick={reset}>
            Clear all <X size={13} />
          </button>
        </div>
      ) : null}
      <div className={'cards' + (list ? ' as-list' : '')}>
        {results.map((item) => (
          <Card key={item.id} item={item} data={props} />
        ))}
      </div>
      {unresolved.map((c) => {
        const alternative = byId.get(c.alternative)
        return (
          <div className="research" key={c.id}>
            <strong>
              {c.brand} {c.model} · Unverified
            </strong>
            <p>
              {c.summary}{' '}
              {alternative && (
                <button className="link" onClick={() => props.details(alternative)}>
                  View {alternative.brand} {alternative.model}
                </button>
              )}
            </p>
            <div className="sources">
              {c.sources.map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.label}
                  <ArrowUpRight size={14} />
                </a>
              ))}
            </div>
          </div>
        )
      })}
      {!results.length && !unresolved.length && (
        <section className="empty">
          {emptySaved ? <Bookmark /> : <SearchX />}
          <h2>{emptySaved ? 'No saved crawlers yet' : 'No matching crawlers'}</h2>
          <p>
            {emptySaved
              ? 'Use the bookmark on a crawler to save it here.'
              : 'Try another model or remove some filters.'}
          </p>
          {emptySaved ? (
            <a className="button primary" href="#browse">
              Browse crawlers
            </a>
          ) : (
            <button className="primary" onClick={reset}>
              Reset search and filters
            </button>
          )}
        </section>
      )}
      {filterOpen && (
        <FilterDialog
          filters={filters}
          items={relevant}
          onClose={() => setFilterOpen(false)}
          onApply={apply}
        />
      )}
    </>
  )
}
