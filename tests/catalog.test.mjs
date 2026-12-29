import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import {
  byId,
  catalog,
  crawlers,
  display,
  emptyFilters,
  filtered,
  getCrawlers,
  groups,
  guide,
  scales,
  scaleGroups,
  scaleGroup,
  inScale,
  images,
  matches,
  ownershipById,
  ratings,
  specNote,
  sortResults,
  unverified,
} from '../src/catalog.ts'

test('catalog IDs are unique and every record includes sources and comparison fields', () => {
  const fields = groups.flatMap((group) => Object.keys(group.specs))
  assert.equal(byId.size, crawlers.length)
  for (const item of crawlers) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    for (const field of fields) assert.ok(Object.hasOwn(item, field), item.id + ' missing ' + field)
    assert.ok(item.sources.length > 0, item.id)
    for (const { url, label } of item.sources) {
      assert.equal(new URL(url).protocol, 'https:')
      assert.ok(label)
    }
    if (item.wheelbase != null && item.length != null)
      assert.ok(item.wheelbase < item.length, item.id)
    for (const field of Object.keys(catalog.metadata.units)) {
      const value = item[field]
      assert.ok(value === null || (Number.isFinite(value) && value > 0))
    }
  }
  for (const item of unverified) {
    assert.ok(!byId.has(item.id))
    if (item.alternative) assert.ok(byId.has(item.alternative))
  }
})

test('every photo has a local file, credit and source', async () => {
  for (const [id, photo] of Object.entries(images)) {
    assert.ok(byId.has(id))
    assert.ok(photo.credit)
    assert.equal(new URL(photo.url).protocol, 'https:')
    await access(new URL('../assets/images/' + photo.file, import.meta.url))
  }
})

test('search covers the HB series, brand names, bodies and scales', () => {
  const hb = byId.get('hb-r4302')
  assert.equal(hb.variants.length, 12)
  for (let n = 4301; n <= 4312; n++) assert.ok(matches(hb, 'r' + n))
  assert.ok(matches(byId.get('wnf-z6761'), '1:43 defender'))
  assert.deepEqual(
    crawlers
      .filter((c) => matches(c, 'Axial scx-24'))
      .map((c) => c.id)
      .sort(),
    ['scx24-base-camp', 'scx24-c10', 'scx24-gladiator', 'scx24-wrangler-jlu'],
  )
  assert.deepEqual(
    crawlers
      .filter((c) => matches(c, 'c8801'))
      .map((c) => c.id)
      .sort(),
    ['jjrc-c8801', 'jjrc-c8801-pro'],
  )
  assert.ok(!matches(byId.get('jiabaile-3601'), '1:43'))
})

test('hobby brands can be found by manufacturer, platform and part number', () => {
  const traxxas = crawlers.filter((c) => filtered(c, { ...emptyFilters, brands: ['Traxxas'] }))
  assert.equal(traxxas.length, 3)
  assert.ok(traxxas.every((c) => matches(c, '1:18 TRX4M')))
  for (const [id, query] of [
    ['trx-4m-defender', '97054-1'],
    ['fms-fcx24-power-wagon', 'FCX24 Power Wagon'],
    ['kyosho-mini-z-lc300', 'Kyosho Mini Z LC300'],
    ['redcat-ascent-18-apex', 'Redcat Ascent 18 brushless'],
    ['enduro24-sendero', 'Team Associated Sendero'],
    ['hpi-venture18-cc', 'HPI 160808'],
    ['hobbyplus-cr18p-rock-van', 'HobbyPlus Rock Van'],
  ]) {
    const item = byId.get(id)
    assert.ok(matches(item, query), query)
    assert.ok(images[id])
  }
})

test('equal weights preserve the battery distinction when comparing', () => {
  const [bronco, k10] = getCrawlers(['trx-4m-bronco', 'trx-4m-k10'])
  assert.equal(display(bronco, 'weight'), '468 g (without battery)')
  assert.equal(display(k10, 'weight'), '468 g (with battery)')
  assert.equal(display(k10, 'weight', 'imperial'), '16.51 oz (with battery)')
  assert.equal(display(k10, 'weight', 'metric', true), '468 g')
})

test('USD price ranges and ordering never treat unknown or foreign prices as zero', () => {
  for (const key of ['price', 'expensive']) {
    const result = sortResults(crawlers, key)
    assert.equal(result.at(-1).price, null)
    assert.ok(result[0].price)
  }
  const cheap = crawlers.filter((c) => filtered(c, { ...emptyFilters, max: '50' }))
  assert.ok(cheap.some((c) => c.brand === 'HB Toys'))
  assert.ok(cheap.every((c) => c.price && c.price <= 50))
  assert.ok(display(byId.get('electrobotic-rock-crawler'), 'price').includes('₹'))
})

test('comparison ignores unknown and duplicate IDs and formats measurements without altering the data', () => {
  const [base] = getCrawlers(['bad', 'scx24-base-camp', 'scx24-base-camp'])
  assert.equal(getCrawlers(['bad', base.id, base.id]).length, 1)
  assert.equal(display(base, 'length', 'imperial'), '8.86 in')
  assert.equal(display(base, 'weight', 'imperial'), '8 oz')
  assert.equal(display(base, 'length'), '225 mm')
  assert.equal(display(byId.get('mrc24'), 'length'), '—')
})

test('scale guide covers every scale with sources for run time and repair guidance', () => {
  assert.deepEqual(
    guide.entries.flatMap((entry) => entry.scales).sort((a, b) => b - a),
    scales,
  )
  assert.deepEqual(catalog.guide, guide)
  for (const entry of guide.entries) {
    assert.ok(entry.course)
    for (const key of Object.keys(guide.topics)) {
      const { text, sources } = entry[key]
      assert.ok(text.length > 0)
      if (['runtime', 'reliability', 'brushless'].includes(key)) assert.ok(sources.length)
      for (const { label, url } of sources) {
        assert.ok(label)
        assert.equal(new URL(url).protocol, 'https:')
      }
    }
  }
})

test('new micro models keep separate identities, with color options searchable by code', () => {
  for (const id of ['sniclo-enano-8031', '4drc-h8-3', 'smawler']) {
    assert.equal(byId.get(id).scale, 43)
    assert.ok(images[id])
  }
  assert.equal(byId.get('smawler').format, 'DIY')
  assert.equal(byId.get('smawler').length, null)
  for (const code of ['3601', '3602', '3603', '3604']) {
    const results = crawlers.filter((item) => matches(item, '1:36 ' + code + 'A'))
    assert.deepEqual(
      results.map((item) => item.id),
      ['jiabaile-' + code],
    )
  }
  assert.ok(matches(byId.get('jiabaile-3603'), 'VoleRusher'))
  assert.ok(matches(byId.get('sniclo-enano-8031'), 'SNT Niva'))
})

test('every model has documented ownership ratings and exports its supporting sources', () => {
  assert.deepEqual(new Set(Object.keys(ownershipById)), new Set(byId.keys()))
  for (const c of catalog.models) {
    for (const [key, rating] of Object.entries(ratings)) {
      assert.ok(rating.values[c[key]], c.id + ' missing rating for ' + key)
      if (key !== 'motorType') assert.ok(specNote(c, key).trim().length > 0, c.id)
      assert.ok(filtered(c, { ...emptyFilters, [key]: c[key] }))
    }
    for (const source of ownershipById[c.id].sources) assert.ok(c.sources.includes(source))
    assert.equal(new Set(c.sources.map((s) => s.url)).size, c.sources.length)
  }
})

test('motor and ownership filters combine and keep incomplete evidence distinct', () => {
  const filters = {
    ...emptyFilters,
    motorType: 'Brushed',
    batteryAccess: 'Internal',
    partsSupport: 'Extensive',
    repairEase: 'Advanced',
  }
  assert.deepEqual(
    crawlers.filter((c) => filtered(c, filters)).map((c) => c.id),
    ['jiabaile-3601'],
  )
  const unknown = byId.get('electrobotic-rock-crawler')
  assert.equal(unknown.partsSupport, 'Unverified')
  assert.equal(unknown.repairEase, 'Unknown')
  assert.ok(!filtered(unknown, { ...emptyFilters, batteryAccess: 'Swappable' }))
})

test('brushless searches and filters include installed conversions and exclude upgrade kits', () => {
  const results = crawlers.filter((c) => filtered(c, { ...emptyFilters, motorType: 'Brushless' }))
  assert.deepEqual(
    crawlers.filter((c) => matches(c, 'brushless')),
    results,
  )
  assert.deepEqual(
    scales.map((scale) => results.filter((c) => c.scale === scale).length),
    [0, 0, 0, 1, 3, 2, 5],
  )
  assert.ok(
    results.every(
      (c) => ['RTR', 'ARTR'].includes(c.format) && /brushless/i.test(c.motor) && images[c.id],
    ),
  )
  assert.ok(matches(byId.get('fairrc-fcx24-k5-brushless'), 'brushless 1:24 K5'))
  for (const c of getCrawlers(['scx24-base-camp', 'trx-4m-defender'])) {
    assert.ok(c.notes.some((note) => note.includes('brushless')))
    assert.equal(c.motorType, 'Brushed')
    assert.ok(!matches(c, 'brushless'))
  }
})

test('group links and exact scale links filter the same catalog without changing any scales', () => {
  assert.deepEqual(
    scaleGroups.map((g) => g.key),
    ['43', '35-36', '30-32', '24', '18'],
  )
  assert.deepEqual(
    scaleGroups.map((g) => g.label),
    ['1:43', '1:35–36', '1:30–32', '1:24', '1:18'],
  )
  for (const item of crawlers) {
    const exact = String(item.scale)
    const group = scaleGroup(exact)
    assert.ok(group)
    assert.ok(inScale(item.scale, ''))
    assert.ok(inScale(item.scale, exact))
    assert.deepEqual(
      scaleGroups.filter((g) => inScale(item.scale, g.key)),
      [group],
    )
    assert.ok(matches(item, group.label))
    assert.ok(matches(item, '1/' + exact))
  }
  assert.equal(scaleGroup('31'), undefined)
  assert.equal(scaleGroup('36').key, '35-36')
  assert.ok(!inScale(35, '36'))
  assert.ok(!inScale(32, '30'))
  assert.ok(!inScale(31, '30-32'))
  assert.deepEqual(
    crawlers.filter((c) => inScale(c.scale, '30-32')),
    crawlers.filter((c) => matches(c, '1/30-32')),
  )
})
test('SC30 aliases, budget models, assembly kits and battery requirements stay distinct', () => {
  const axial = crawlers.filter((c) => matches(c, 'SC30'))
  assert.equal(axial.length, 5)
  assert.deepEqual(
    axial,
    crawlers.filter((c) => matches(c, 'Axial 1:30 SCX30')),
  )
  assert.ok(axial.every((c) => c.format === 'RTR' && c.batteryAccess === 'Swappable'))
  assert.deepEqual(
    crawlers.filter((c) => matches(c, 'AX30')).map((c) => c.id),
    ['austar-ax30'],
  )
  assert.notEqual(byId.get('jjrc-c8842').id, byId.get('austar-ax30').id)
  for (const [format, ids] of [
    ['ARTR', ['furitek-krawl-30-trail-pro', 'furitek-krawl-30-comp', 'furitek-krawl-buggy-30-4ws']],
    ['Kit', ['orlandoo-oh32a03', 'orlandoo-oh35a01']],
  ]) {
    assert.deepEqual(
      crawlers
        .filter((c) => filtered(c, { ...emptyFilters, formats: [format] }))
        .map((c) => c.id)
        .sort(),
      ids.sort(),
    )
  }
  assert.equal(byId.get('furitek-fx132-nomad').format, 'RTR')
  assert.equal(byId.get('redcat-ascent-32-v2').width, 98)
  assert.equal(byId.get('scx30-bronco').width, 72)
})
