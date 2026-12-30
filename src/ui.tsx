import { useEffect, useRef, type ReactNode, type Ref } from 'react'
import { ArrowUpRight, Bookmark, Check, ImageOff, Search, X } from 'lucide-react'
import {
  images,
  metadata,
  display,
  specNote,
  ratings,
  ratingFields,
  type Spec,
  type Crawler,
  type Units,
} from './catalog'

import logo from '../assets/crawler.svg?inline'
const photoURLs = import.meta.glob<string>('../assets/images/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

export function SpecValue({ item, field, units }: { item: Crawler; field: Spec; units: Units }) {
  const note = specNote(item, field)
  const value = display(item, field, units)
  return note ? (
    <>
      <strong>{value}</strong>
      <span className="spec-note">{note}</span>
    </>
  ) : (
    value
  )
}

export function OwnershipKey() {
  return (
    <details className="rubric">
      <summary>How we rate ownership</summary>
      <p>
        We use manuals, product listings and repair guides to assess each configuration. We haven’t
        bench-tested these trucks. Parts listings can change and local stock varies.
      </p>
      {ratingFields.map((key) => (
        <div key={key}>
          <h4>{ratings[key].label}</h4>
          {Object.entries(ratings[key].values).map(([label, text]) => (
            <p key={label}>
              <b>{label}</b> — {text}
            </p>
          ))}
        </div>
      ))}
    </details>
  )
}

export function Logo({ onHome }: { onHome: () => void }) {
  return (
    <a href="#browse" onClick={onHome} className="logo" aria-label={metadata.name + ' home'}>
      <img src={logo} alt="" width="44" height="28" />
      <span>{metadata.name}</span>
    </a>
  )
}

export function ProductImage({ item }: { item: Crawler }) {
  const image = images[item.id]
  return (
    <span className={'photo ' + item.id}>
      {image ? (
        <img
          src={photoURLs['../assets/images/' + image.file]}
          alt={item.brand + ' ' + item.model}
          draggable="false"
        />
      ) : (
        <span className="no-photo">
          <ImageOff size={22} />
          Photo unavailable
        </span>
      )}
    </span>
  )
}

export function Save({
  item,
  saved,
  onToggle,
}: {
  item: Crawler
  saved: boolean
  onToggle: () => void
}) {
  const label = (saved ? 'Unsave ' : 'Save ') + item.model
  return (
    <button
      className="save icon"
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={label}
      title={label}
    >
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export function CheckBox({ active }: { active: boolean }) {
  return (
    <span className={'checkbox' + (active ? ' checked' : '')} aria-hidden="true">
      {active && <Check size={13} strokeWidth={3} />}
    </span>
  )
}

export function SearchField({
  value,
  onChange,
  placeholder,
  inputRef,
  shortcut,
}: {
  value: string
  onChange: (text: string) => void
  placeholder: string
  inputRef?: Ref<HTMLInputElement>
  shortcut?: boolean
}) {
  return (
    <div className="search">
      <Search size={19} />
      <input
        type="text"
        ref={inputRef}
        placeholder={placeholder}
        value={value}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
      />
      {value ? (
        <button className="icon" aria-label="Clear search" onClick={() => onChange('')}>
          <X size={16} />
        </button>
      ) : (
        shortcut && <kbd>/</kbd>
      )}
    </div>
  )
}

export function UnitSwitch({ units, change }: { units: Units; change: (units: Units) => void }) {
  return (
    <div className="switch units" role="group" aria-label="Measurement units">
      {(['metric', 'imperial'] as const).map((u) => (
        <button key={u} onClick={() => change(u)} aria-pressed={units === u}>
          {u === 'metric' ? 'Metric' : 'Imperial'}
        </button>
      ))}
    </div>
  )
}

export function Dialog({
  title,
  onClose,
  children,
  footer,
  variant = '',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  variant?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      className={'modal ' + variant}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-title">
          <h2>{title}</h2>
          <button className="icon close" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </dialog>
  )
}

export function Sources({ item }: { item: Crawler }) {
  const photo = images[item.id]
  return (
    <div className="sources">
      {[
        ...item.sources,
        ...(photo ? [{ label: 'Photo · ' + photo.credit, url: photo.url }] : []),
      ].map((s) => (
        <a target="_blank" rel="noopener noreferrer" href={s.url} key={s.url}>
          {s.label}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  )
}

export function Notes({ item }: { item: Crawler }) {
  return (
    <ul className="notes">
      {item.notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  )
}
