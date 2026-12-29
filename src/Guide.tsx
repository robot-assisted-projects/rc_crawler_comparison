import { useRef, useState, useEffect } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { crawlers, display, guide, type Crawler, type Units } from './catalog'
import { Dialog, UnitSwitch } from './ui'

type Topic = keyof typeof guide.topics
const topics = Object.keys(guide.topics) as Topic[]
const classes = guide.entries.map((entry) => {
  const models = crawlers.filter((item) => item.scale === entry.scale)
  const measured = models.filter((item) => item.length).sort((a, b) => a.length! - b.length!)
  const priced = models
    .filter((item) => item.format === 'RTR' && item.price != null)
    .sort((a, b) => a.price! - b.price!)
  const brushlessCount = models.filter(
    (c) => c.motorType === 'Brushless' && c.format === 'RTR',
  ).length
  return { ...entry, count: models.length, measured, priced, brushlessCount }
})
const totalBrushless = classes.reduce((sum, entry) => sum + entry.brushlessCount, 0)
const longest = Math.max(...crawlers.map((item) => item.length ?? 0))

function range(items: Crawler[], field: 'length' | 'price', units: Units) {
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return '—'
  const end = display(last, field, units)
  if (first[field] === last[field]) return end
  return display(first, field, units).split(' ')[0] + '–' + end
}

type Props = {
  onClose: () => void
  onBrowse: (scale: number, brushless?: boolean) => void
  units: Units
  change: (units: Units) => void
}

function selectedTopic() {
  return topics.find((key) => window.location.hash === '#guide/' + key) ?? 'driving'
}

export function Guide({ onClose, onBrowse, units, change }: Props) {
  const [topic, setTopic] = useState<Topic>(selectedTopic)
  const brushless = topic === 'brushless'
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    const sync = () => setTopic(selectedTopic())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function choose(key: Topic) {
    const section = panel.current
    const body = section?.parentElement
    if (section && body) body.scrollTop = Math.min(body.scrollTop, section.offsetTop)
    setTopic(key)
    history.replaceState(null, '', '#guide/' + key)
  }
  return (
    <Dialog title="Scale guide" onClose={onClose} variant="scale-guide">
      <div className="row spread">
        <h3>Actual model lengths</h3>
        <UnitSwitch units={units} change={change} />
      </div>
      <p className="length-note">
        For the same truck, 1:18 is larger than 1:43. Pale orange shows the range from shortest to
        longest.
      </p>
      <div className="scale-chart">
        {classes.map(({ scale, measured }) => {
          const min = measured[0]?.length
          const max = measured.at(-1)?.length
          if (!min || !max) return null
          return (
            <div key={scale}>
              <strong>1:{scale}</strong>
              <span aria-hidden="true">
                <i style={{ width: (max / longest) * 100 + '%' }}>
                  <b style={{ width: (min / max) * 100 + '%' }} />
                </i>
              </span>
              <span>{range(measured, 'length', units)}</span>
            </div>
          )
        })}
      </div>
      <section ref={panel}>
        <div className="guide-topics" role="group" aria-label="Compare by topic">
          {topics.map((key) => (
            <button key={key} aria-pressed={topic === key} onClick={() => choose(key)}>
              {guide.topics[key].label}
            </button>
          ))}
        </div>
        <p className="guide-intro" aria-live="polite">
          {guide.topics[topic].intro}
          {brushless && (
            <button className="link brushless-link" onClick={() => onBrowse(0, true)}>
              View all {totalBrushless} brushless trucks <ArrowRight size={14} />
            </button>
          )}
        </p>
        <dl className="tradeoffs">
          {classes.map((entry) => {
            const { scale, course, priced } = entry
            const count = brushless ? entry.brushlessCount : entry.count
            const { text, sources } = entry[topic]
            return (
              <div key={scale}>
                <dt>
                  <strong>1:{scale}</strong>
                  <span>{course}</span>
                  {count ? (
                    <button
                      onClick={() => onBrowse(scale, brushless)}
                      aria-label={`Browse ${count} ${brushless ? 'brushless ' : ''}crawlers at 1:${scale}`}
                    >
                      {count} {count === 1 ? 'model' : 'models'} <ArrowRight size={13} />
                    </button>
                  ) : (
                    <small>None verified</small>
                  )}
                </dt>
                <dd>
                  {topic === 'buying' && <strong>{range(priced, 'price', units)}</strong>}
                  <p>{text}</p>
                  {!!sources.length && (
                    <div className="sources">
                      {sources.map(({ label, url }) => (
                        <a href={url} key={url} target="_blank" rel="noopener noreferrer">
                          {label} <ArrowUpRight size={13} />
                        </a>
                      ))}
                    </div>
                  )}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>
    </Dialog>
  )
}
