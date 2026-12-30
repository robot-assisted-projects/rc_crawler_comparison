import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Bookmark, Columns2, Menu, X } from 'lucide-react'
import {
  compareLimit,
  getCrawlers,
  scaleGroup,
  validIds,
  type Crawler,
  type Units,
} from './catalog'
import { Browse } from './Browse'
import { Guide } from './Guide'
import { Compare, CompareBar } from './Compare'
import { About, DetailsDialog, PickDialog, toggle } from './Dialogs'
import { Logo, UnitSwitch } from './ui'
import './style.css'

// Keep the original storage key so existing bookmarks survive the rename.
const savedKey = 'crawlbase-saved'
const route = () => window.location.hash.slice(1) || 'browse'
const inGuide = () => route() === 'guide' || route().startsWith('guide/')
const browseRoute = (scale: string, brushless: boolean) => {
  const suffix = scale ? '/' + scale : ''
  return brushless ? 'brushless' + suffix : scale ? 'scale' + suffix : 'browse'
}
const comparison = () =>
  route().startsWith('compare/') ? validIds(route().slice(8).split(',')).slice(0, compareLimit) : []

function loadSaved(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(savedKey) || '[]')
    if (Array.isArray(ids)) return validIds(ids)
  } catch {
    /* Some browsers restrict storage. */
  }
  return []
}
type DialogName = 'guide' | 'about' | 'pick' | Crawler | null

function App() {
  const [page, setPage] = useState(() => (inGuide() ? 'browse' : route()))
  const [browseKey, setBrowseKey] = useState(0)
  const [selected, setSelected] = useState(comparison)
  const [saved, setSaved] = useState(loadSaved)
  const [units, setUnits] = useState<Units>('metric')
  const [modal, setModal] = useState<DialogName>(() => (inGuide() ? 'guide' : null))
  const [menu, setMenu] = useState(false)
  const [limit, setLimit] = useState(false)
  const previous = useRef({ page: 'browse', scroll: 0 })
  const comparing = page.startsWith('compare/') && selected.length > 1
  const browsing = comparing ? previous.current.page : page
  const [view, size = ''] = browsing.split('/')
  const savedPage = view === 'saved'
  const brushless = view === 'brushless'
  const scale = (savedPage || brushless || view === 'scale') && scaleGroup(size) ? size : ''
  const items = getCrawlers(selected)
  const close = () => {
    if (inGuide()) history.replaceState(null, '', '#' + page)
    setModal(null)
  }
  function setScale(value: string, onlyBrushless = brushless) {
    const next = savedPage
      ? 'saved' + (value ? '/' + value : '')
      : browseRoute(value, onlyBrushless)
    history.replaceState(null, '', '#' + next)
    setPage(next)
  }
  const home = () => {
    previous.current.scroll = 0
    setBrowseKey((key) => key + 1)
    setMenu(false)
    window.scrollTo(0, 0)
  }
  const picker = () => setModal('pick')
  useEffect(() => {
    try {
      localStorage.setItem(savedKey, JSON.stringify(saved))
    } catch {
      /* Keep in memory. */
    }
  }, [saved])
  useEffect(() => {
    function navigate() {
      if (inGuide()) {
        setModal('guide')
        setMenu(false)
        return
      }
      const next = route()
      const ids = comparison()
      if (ids.length >= 2) setSelected(ids)
      setPage(next)
      setModal(null)
      setMenu(false)
      const y = comparing && next === previous.current.page ? previous.current.scroll : 0
      requestAnimationFrame(() => window.scrollTo(0, y))
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [comparing])
  useEffect(() => {
    if (!limit) return
    const timeout = setTimeout(() => setLimit(false), 3000)
    return () => clearTimeout(timeout)
  }, [limit])
  function compare(ids: string[]) {
    if (ids.length < 2) {
      picker()
      return
    }
    if (!comparing) previous.current = { page, scroll: window.scrollY }
    const hash = 'compare/' + ids.join(',')
    setSelected(ids)
    close()
    if (!comparing) window.location.hash = hash
    else {
      history.replaceState(null, '', '#' + hash)
      setPage(hash)
      window.scrollTo(0, 0)
    }
  }
  function back() {
    window.location.hash = previous.current.page
  }
  function select(item: Crawler) {
    const ids = toggle(selected, item.id)
    if (ids.length > compareLimit) {
      setLimit(true)
      return
    }
    setLimit(false)
    if (comparing) {
      if (ids.length > 1) {
        compare(ids)
        return
      }
      back()
    }
    setSelected(ids)
    close()
  }
  const save = (item: Crawler) => setSaved(toggle(saved, item.id))
  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <Logo onHome={home} />
          <nav
            aria-label="Main navigation"
            className={menu ? 'open' : ''}
            onClick={() => setMenu(false)}
          >
            <a
              href="#browse"
              onClick={home}
              aria-current={!savedPage && !comparing ? 'page' : undefined}
            >
              Explore
            </a>
            <button onClick={() => (window.location.hash = 'guide')}>Scale guide</button>
            <button onClick={() => setModal('about')}>About</button>
          </nav>
          <div className="header-actions">
            <a
              className="saved"
              href="#saved"
              aria-current={savedPage ? 'page' : undefined}
              aria-label={'Saved crawlers, ' + saved.length}
              onClick={() => setMenu(false)}
            >
              <Bookmark size={18} fill={savedPage ? 'currentColor' : 'none'} />
              <span>Saved</span>
              {!!saved.length && <b>{saved.length}</b>}
            </a>
            <button
              className="primary"
              onClick={() => {
                setMenu(false)
                comparing ? picker() : compare(selected)
              }}
            >
              <Columns2 size={17} />
              {comparing ? 'Edit' : 'Compare'}
              <span className="count">{selected.length}</span>
            </button>
            <button
              className="icon menu-btn"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div hidden={comparing}>
          <Browse
            key={browseKey}
            savedPage={savedPage}
            scale={scale}
            brushless={brushless}
            setScale={setScale}
            saved={saved}
            selected={selected}
            units={units}
            onSave={save}
            onSelect={select}
            details={setModal}
          />
        </div>
        {comparing && (
          <Compare
            items={items}
            edit={picker}
            remove={select}
            details={setModal}
            units={units}
            change={setUnits}
            back={back}
          />
        )}
      </main>
      <footer className={'footer wrap' + (selected.length && !comparing ? ' padded' : '')}>
        <span>
          USD unless marked · <button onClick={() => setModal('about')}>About the data</button>
        </span>
        <UnitSwitch units={units} change={setUnits} />
      </footer>
      {!!items.length && !comparing && (
        <CompareBar
          items={items}
          edit={picker}
          clear={() => setSelected([])}
          compare={() => compare(selected)}
          remove={select}
        />
      )}
      {limit && (
        <div className="toast" role="alert">
          Compare up to {compareLimit} crawlers. Remove one to add another.
        </div>
      )}
      {modal === 'guide' && (
        <Guide
          onClose={close}
          onBrowse={(value, onlyBrushless = false) => {
            home()
            setModal(null)
            window.location.hash = browseRoute(value, onlyBrushless)
          }}
          units={units}
          change={setUnits}
        />
      )}
      {modal === 'about' && <About onClose={close} />}
      {modal === 'pick' && <PickDialog selected={selected} onClose={close} onApply={compare} />}
      {modal && typeof modal === 'object' && (
        <DetailsDialog
          onClose={close}
          item={modal}
          units={units}
          change={setUnits}
          saved={saved.includes(modal.id)}
          selected={selected}
          onSave={() => save(modal)}
          onSelect={() => select(modal)}
        />
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
