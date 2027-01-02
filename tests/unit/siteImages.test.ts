import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { CATEGORY_IDS, currentCategorySlug } from '@/lib/categorySlugs'
import { categoryImageName, isImageName, productImageName, siteImageUrl, stripExtension } from '@/lib/siteImages'
import { isOriginAllowed } from '@/utils/cors'
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS } from '../../prisma/catalogSeedData.ts'

const ROOT = 'assets/site-images/'
const manifest: { set: string; name: string; file: string; bytes: number }[] = JSON.parse(
  readFileSync(`${ROOT}manifest.json`, 'utf8')
)
const names = new Set(manifest.map((i) => `${i.set}/${i.name}`))

test('the manifest matches the files, one row per picture', () => {
  assert.equal(names.size, manifest.length)
  for (const image of manifest) {
    assert.ok(isImageName(image.set) && isImageName(image.name), image.file)
    assert.equal(statSync(ROOT + image.file).size, image.bytes, image.file)
  }
})

test('every seeded product and category has a picture that exists', () => {
  for (const product of CATALOG_PRODUCTS) assert.ok(names.has(`daybreak/${productImageName(product)}`), product.slug)
  for (const category of CATALOG_CATEGORIES) {
    assert.ok(names.has(`daybreak/${categoryImageName(category.slug)}`), category.slug)
    assert.ok(CATEGORY_IDS[category.slug], category.slug)
  }
  assert.ok(existsSync(ROOT))
})

test('names are strict, so nothing else can reach storage', () => {
  for (const bad of ['', '..', 'a/b', 'A', 'a..b', 'a%2fb', '-a', undefined, ['a']]) assert.equal(isImageName(bad), false)
  assert.equal(stripExtension('phone-a.webp'), 'phone-a')
  assert.equal(
    siteImageUrl('daybreak/phone-a.webp', 'https://x.supabase.co/'),
    'https://x.supabase.co/storage/v1/object/public/site-images/daybreak/phone-a.webp'
  )
})

test('former category slugs resolve, unknown ones pass through', () => {
  assert.equal(currentCategorySlug('tv-and-appliances'), 'tvs-appliances')
  assert.equal(currentCategorySlug('gaming'), 'gaming')
  assert.equal(currentCategorySlug('constructor'), 'constructor')
})

test('our preview builds may call the API, look-alikes may not', () => {
  assert.ok(isOriginAllowed('https://angaadi-ui-git-some-branch-maggimageshs-projects.vercel.app', []))
  assert.equal(isOriginAllowed('https://angaadi-ui-git-x-someone-else.vercel.app', []), false)
  assert.equal(isOriginAllowed('https://evil.com/angaadi-ui-x-maggimageshs-projects.vercel.app', []), false)
})
