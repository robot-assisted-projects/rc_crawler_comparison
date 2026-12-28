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
  images,
  matches,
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
    assert.ok(!item.wheelbase || item.wheelbase < item.length)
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
    ['scx24-base-camp', 'scx24-gladiator'],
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
