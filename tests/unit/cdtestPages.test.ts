// Tests for the change-detection test pages (src/cdtest/pages.js). Pure rendering only, no database.
import assert from 'node:assert/strict'
import test, { describe } from 'node:test'

type Out = { status: number; body: string; headers?: Record<string, string>; delayMs?: number }
type Mod = {
  VERSIONED_PAGES: string[]
  versionsOf: (page: string) => string[]
  renderPage: (page: string, version: string) => Out
  renderTick: (count: number) => string
}

// A computed specifier keeps tsc from type-checking the plain .js module.
const mod: Mod = await import(new URL('../../src/cdtest/pages.js', import.meta.url).href)

const visibleText = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('/cdtest pages', () => {
  test('every page and version renders byte-identically twice', () => {
    for (const page of mod.VERSIONED_PAGES) {
      for (const v of mod.versionsOf(page)) {
        assert.equal(mod.renderPage(page, v).body, mod.renderPage(page, v).body, `${page} ${v}`)
      }
    }
  })

  test('only static has a single version, only money has v3', () => {
    assert.deepEqual(mod.versionsOf('static'), ['v1'])
    assert.deepEqual(mod.versionsOf('money'), ['v1', 'v2', 'v3'])
    assert.deepEqual(mod.versionsOf('price'), ['v1', 'v2'])
  })

  test('price v2 changes only the keyboard price', () => {
    const a = mod.renderPage('price', 'v1').body
    const b = mod.renderPage('price', 'v2').body
    assert.equal(b, a.replace('$89.00', '$79.00'))
  })

  test('spaces v2 keeps the visible text of v1 but changes the source', () => {
    const a = mod.renderPage('spaces', 'v1').body
    const b = mod.renderPage('spaces', 'v2').body
    assert.notEqual(a, b)
    assert.equal(visibleText(b), visibleText(a))
    assert.ok(!b.includes('<br'))
  })

  test('status pages', () => {
    assert.equal(mod.renderPage('gone', 'v2').status, 404)
    assert.equal(mod.renderPage('err500', 'v2').status, 500)
    assert.equal(mod.renderPage('auth', 'v2').status, 401)
    assert.match(mod.renderPage('auth', 'v2').headers!['WWW-Authenticate'], /^Basic/)
    assert.equal(mod.renderPage('redirect', 'v2').status, 301)
    assert.equal(mod.renderPage('redirect', 'v2').headers!.Location, '/cdtest/price')
    assert.equal(mod.renderPage('slow', 'v2').delayMs, 90_000)
  })

  test('large has 200 rows and v2 changes only Product 137', () => {
    const a = mod.renderPage('large', 'v1').body
    const b = mod.renderPage('large', 'v2').body
    assert.equal((a.match(/<tr><td class="name">Product /g) || []).length, 200)
    assert.ok(a.includes('<td class="name">Product 001</td><td class="price">$10.01</td>'))
    assert.equal(b, a.replace('<td class="name">Product 137</td><td class="price">$11.37</td>', '<td class="name">Product 137</td><td class="price">$99.99</td>'))
  })

  test('tick renders its counter', () => {
    assert.ok(mod.renderTick(7).includes('<td class="name">Visitor counter</td><td class="price">7</td>'))
  })
})
