import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Link2, Plus, X } from 'lucide-react'
import {
  display,
  specNote,
  groups,
  compareLimit,
  type Crawler,
  type Spec,
  type Units,
} from './catalog'
import { OwnershipKey, SpecValue, CheckBox, Notes, ProductImage, Sources, UnitSwitch } from './ui'

interface CompareProps {
  items: Crawler[]
  edit: () => void
  remove: (item: Crawler) => void
}

export function CompareBar({
  items,
  edit,
  remove,
  compare,
  clear,
}: CompareProps & { compare: () => void; clear: () => void }) {
  return (
    <aside className="tray" aria-label="Crawlers to compare">
      <div className="tray-inner wrap">
        <div className="row thumbs">
          {items.map((item) => (
            <div className="thumb" key={item.id}>
              <ProductImage item={item} />
              <button
                className="icon"
                aria-label={'Remove ' + item.model}
                onClick={() => remove(item)}
              >
                <X size={11} />
              </button>
            </div>
          ))}
          {items.length < compareLimit && (
            <button className="add-slot" onClick={edit} aria-label="Add to selection">
              <Plus size={18} />
            </button>
          )}
        </div>
        <span className="tray-count" aria-live="polite">
          {items.length} of {compareLimit} selected
        </span>
        <button className="link" onClick={clear}>
          Clear
        </button>
        <button className="primary" onClick={compare}>
          {items.length > 1 ? 'Compare' : 'Add crawler'} <ArrowRight size={16} />
        </button>
      </div>
    </aside>
  )
}

export function Compare({
  items,
  edit,
  remove,
  details,
  units,
  change,
  back,
}: CompareProps & {
  details: (item: Crawler) => void
  units: Units
  change: (u: Units) => void
  back: () => void
}) {
  const [different, setDifferent] = useState(false)
  const [copied, setCopied] = useState(false)
  const [link, setLink] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setLink(window.location.href)
    }
  }
  return (
    <div className="compare-page">
      <button className="back" onClick={back}>
        <ArrowLeft size={16} />
        Back to crawlers
      </button>
      <div className="row spread compare-title">
        <h1>Compare crawlers</h1>
        <div className="row">
          {location.protocol !== 'file:' && (
            <button className="secondary" onClick={copy}>
              {copied ? <Check size={16} /> : <Link2 size={16} />}
              {copied ? 'Link copied' : 'Copy link'}
            </button>
          )}
          <button className="primary" onClick={edit}>
            <Plus size={16} />
            {items.length === compareLimit ? 'Edit selection' : 'Add crawler'}
          </button>
        </div>
      </div>
      {link && (
        <input
          className="copy"
          aria-label="Comparison link"
          value={window.location.href}
          onFocus={(e) => e.target.select()}
          readOnly
          autoFocus
        />
      )}
      <div className="row spread compare-settings">
        <button
          className="select"
          aria-pressed={different}
          onClick={() => setDifferent(!different)}
        >
          <CheckBox active={different} />
          Differences only
        </button>
        <UnitSwitch units={units} change={change} />
      </div>
      <OwnershipKey />
      {items.length > 2 && (
        <p className="scroll-hint">
          Swipe sideways to see all {items.length} models <ArrowRight size={13} />
        </p>
      )}
      <div className="table-scroll" role="region" tabIndex={0} aria-label="Comparison table">
        <table
          style={
            { minWidth: 154 + 210 * items.length, '--columns': items.length } as React.CSSProperties
          }
        >
          <thead>
            <tr>
              <th scope="col">Model</th>
              {items.map((item) => (
                <th key={item.id} scope="col">
                  <button className="table-name" onClick={() => details(item)}>
                    <ProductImage item={item} />
                    <span>
                      <span className="brand">{item.brand}</span>
                      {item.model}
                    </span>
                  </button>
                  <button
                    className="icon remove"
                    onClick={() => remove(item)}
                    aria-label={'Remove ' + item.model}
                  >
                    <X size={16} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((group) => {
            const rows = (Object.entries(group.specs) as [Spec, string][]).filter(
              ([field]) =>
                !different ||
                new Set(items.map((c) => display(c, field, units) + specNote(c, field))).size > 1,
            )
            return rows.length ? (
              <tbody key={group.title}>
                <tr className="group">
                  <th scope="rowgroup" colSpan={items.length + 1}>
                    <span>{group.title}</span>
                  </th>
                </tr>
                {rows.map(([field, label]) => (
                  <tr key={field}>
                    <th scope="row">{label}</th>
                    {items.map((item) => (
                      <td key={item.id}>
                        <SpecValue item={item} field={field} units={units} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : null
          })}
          <tbody>
            <tr className="group">
              <th scope="rowgroup" colSpan={items.length + 1}>
                <span>Research</span>
              </th>
            </tr>
            <tr>
              <th scope="row">Highlights</th>
              {items.map((item) => (
                <td key={item.id}>{item.summary}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Notes</th>
              {items.map((item) => (
                <td key={item.id}>
                  <Notes item={item} />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Sources</th>
              {items.map((item) => (
                <td key={item.id}>
                  <Sources item={item} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="table-note">
        A dash means a specification is unavailable. Prices reflect individual listings and can
        change.
      </p>
    </div>
  )
}
