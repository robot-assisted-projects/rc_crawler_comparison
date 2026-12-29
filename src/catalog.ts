import micro from '../data/micro.json' with { type: 'json' }
import mini from '../data/mini.json' with { type: 'json' }
import large from '../data/large.json' with { type: 'json' }
import photos from '../data/photos.json' with { type: 'json' }
import { featured } from './layout.ts'
import metadata from '../data/metadata.json' with { type: 'json' }
import unverified from '../data/unverified.json' with { type: 'json' }
import guide from '../data/guide.json' with { type: 'json' }
import ownership from '../data/ownership.json' with { type: 'json' }
import ratings from '../data/ratings.json' with { type: 'json' }
export { metadata, unverified, guide, ratings }

export type Rating = keyof typeof ratings
export const ratingFields = Object.keys(ratings) as Rating[]
type Support = Record<Rating, string> & {
  batteryNote: string
  partsNote: string
  repairNote: string
}
export const ownershipById: Record<string, Support & { sources: Crawler['sources'] }> = ownership

export interface Crawler extends Support {
  id: string
  aliases?: string[]
  brand: string
  model: string
  scale: number
  body: string | null
  format: string | null
  price: number | null
  localPrice?: { currency: string; from: number; to: number }
  length: number | null
  width: number | null
  height: number | null
  wheelbase: number | null
  clearance: number | null
  clearancePoint?: string
  tires: number | null
  weight: number | null
  weightBasis?: string
  drive: string | null
  motor: string | null
  suspension: string | null
  steering: string | null
  battery: string | null
  runtime: number | null
  summary: string
  notes: string[]
  variants?: { code: string; body: string; price: number; url: string }[]
  sources: { label: string; url: string }[]
  evidence: string
}
export type Photo = { file: string; url: string; credit: string }
export const images: Record<string, Photo> = photos
const models: Crawler[] = [...micro, ...mini, ...large].map((item) => {
  const { sources, ...support } = ownershipById[item.id]
  return { ...item, ...support, sources: [...item.sources, ...sources] }
})
export const catalog = { metadata, models, unverified, photos, guide, ratings }
const rank = new Map(featured.map((id, index) => [id, index]))
export const crawlers: Crawler[] = catalog.models.toSorted(
  (a, b) => (rank.get(a.id) ?? featured.length) - (rank.get(b.id) ?? featured.length),
)
export const byId = new Map(crawlers.map((c) => [c.id, c]))
export const brands = Array.from(new Set(crawlers.map((c) => c.brand))).sort((a, b) =>
  a.localeCompare(b),
)
export const scales = Array.from(new Set(crawlers.map((c) => c.scale))).sort((a, b) => b - a)
export const scaleGroups = guide.entries.map((entry) => ({
  ...entry,
  key: entry.scales.join('-'),
  label: '1:' + entry.scales.join('–'),
}))
export function scaleGroup(key: string) {
  return scaleGroups.find(
    (group) => group.key === key || group.scales.some((n) => String(n) === key),
  )
}
export function inScale(scale: number, key: string) {
  if (!key || key === String(scale)) return true
  return scaleGroups.some((group) => group.key === key && group.scales.includes(scale))
}
export const compareLimit = 4

export const groups = [
  {
    title: 'Overview',
    specs: { price: 'Price', scale: 'Scale', body: 'Body style', format: 'Build type' },
  },
  {
    title: 'Ownership',
    specs: {
      batteryAccess: ratings.batteryAccess.label,
      partsSupport: ratings.partsSupport.label,
      repairEase: ratings.repairEase.label,
    },
  },
  {
    title: 'Dimensions',
    specs: {
      length: 'Length',
      width: 'Width',
      height: 'Height',
      wheelbase: 'Wheelbase',
      clearance: 'Ground clearance',
      tires: 'Tire diameter',
      weight: 'Weight',
    },
  },
  {
    title: 'Running gear',
    specs: {
      drive: 'Drivetrain',
      motorType: ratings.motorType.label,
      motor: 'Motor details',
      suspension: 'Suspension',
      steering: 'Steering',
    },
  },
  { title: 'Power', specs: { battery: 'Battery', runtime: 'Run time' } },
] as const

export type Spec = keyof Crawler
export function specNote(c: Crawler, field: Spec) {
  if (field === 'batteryAccess') return c.batteryNote
  if (field === 'partsSupport') return c.partsNote
  if (field === 'repairEase') return c.repairNote
  return ''
}
export type Units = 'metric' | 'imperial'
export function display(c: Crawler, field: Spec, units: Units = 'metric', compact = false) {
  const value = c[field]
  if (field === 'price' && c.localPrice && value == null) {
    const { currency, from, to } = c.localPrice
    const format = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    })
    return format.format(from) + '–' + format.format(to)
  }
  if (value == null) return '—'
  if (typeof value === 'number') {
    switch (field) {
      case 'price':
        return '$' + value.toFixed(2)
      case 'scale':
        return '1:' + value
      case 'weight': {
        const weight = units === 'metric' ? value + ' g' : +(value / 28.34952).toFixed(2) + ' oz'
        return !compact && c.weightBasis ? weight + ' (' + c.weightBasis + ')' : weight
      }
      case 'runtime':
        return value + ' min'
      default: {
        const measurement = units === 'metric' ? value + ' mm' : +(value / 25.4).toFixed(2) + ' in'
        return field === 'clearance' && c.clearancePoint
          ? measurement + ' (' + c.clearancePoint + ')'
          : measurement
      }
    }
  }
  return String(value)
}
export function validIds(values: string[]): string[] {
  return [...new Set(values.filter((id) => byId.has(id)))]
}
export function getCrawlers(ids: string[]): Crawler[] {
  return validIds(ids).map((id) => byId.get(id)!)
}
function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '')
}
export function matches(c: Crawler, query: string) {
  const haystack = normalize(
    [
      c.brand,
      c.model,
      c.id,
      c.body,
      c.aliases?.join(' '),
      '1:' + c.scale,
      c.format,
      c.drive,
      c.motor,
      c.motorType,
      c.variants?.map((v) => v.code + ' ' + v.body).join(' '),
    ].join(' '),
  )
  return query
    .trim()
    .split(/\s+/)
    .every((word) =>
      /^1[:/]\d+(?:[-–]\d+)?$/.test(word)
        ? inScale(c.scale, word.slice(2).replace('–', '-'))
        : haystack.includes(normalize(word)),
    )
}

export type Filters = Record<Rating, string> & {
  brands: string[]
  formats: string[]
  min: string
  max: string
}
export const emptyFilters: Filters = {
  motorType: '',
  batteryAccess: '',
  partsSupport: '',
  repairEase: '',
  brands: [],
  formats: [],
  min: '',
  max: '',
}
export function filtered(c: Crawler, filters: Filters) {
  const { brands, formats, min, max } = filters
  return (
    ratingFields.every((key) => !filters[key] || c[key] === filters[key]) &&
    (!brands.length || brands.includes(c.brand)) &&
    (!formats.length || (c.format && formats.includes(c.format))) &&
    (!min || (c.price != null && c.price >= Number(min))) &&
    (!max || (c.price != null && c.price <= Number(max)))
  )
}
export const sorts = {
  featured: 'Featured',
  price: 'Price: low to high',
  expensive: 'Price: high to low',
  length: 'Length: shortest first',
  weight: 'Weight: lightest first',
  brand: 'Brand: A–Z',
}
export type SortKey = keyof typeof sorts
export function sortResults(list: Crawler[], key: SortKey) {
  if (key === 'featured') return list
  if (key === 'brand')
    return list.toSorted((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model))
  const field = key === 'expensive' ? 'price' : key
  return list.toSorted((a, b) => {
    const x = a[field],
      y = b[field]
    if (x == null || y == null) return Number(x == null) - Number(y == null)
    return key === 'expensive' ? y - x : x - y
  })
}
