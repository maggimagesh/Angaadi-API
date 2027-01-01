// Unit tests for the catalogue seed data (prisma/catalogSeedData.ts).
import assert from 'node:assert/strict'
import test, { describe } from 'node:test'
import {
  CATALOG_CATEGORIES,
  CATALOG_PRODUCTS,
  validateCatalog,
} from '../../prisma/catalogSeedData.ts'

const EXPECTED_SLUGS = [
  'mobiles-tablets',
  'laptops-computers',
  'tvs-appliances',
  'audio-headphones',
  'home-kitchen',
  'smartwatches',
  'fashion-lifestyle',
  'beauty-personal-care',
  'books-media',
  'sports-fitness',
  'grocery-gourmet',
  'gaming',
  'baby-care',
  'pet-supplies',
  'automotive',
  'furniture',
]

describe('catalogue seed data', () => {
  test('has the 16 expected categories in display order', () => {
    assert.deepEqual(
      CATALOG_CATEGORIES.map((c) => c.slug),
      EXPECTED_SLUGS
    )
    assert.deepEqual(
      CATALOG_CATEGORIES.map((c) => c.displayorder),
      EXPECTED_SLUGS.map((_, i) => i + 1)
    )
  })

  test('category fields fit the schema limits', () => {
    for (const category of CATALOG_CATEGORIES) {
      assert.ok(category.description.length <= 100, category.slug)
      assert.ok(category.icon.length <= 10, category.slug)
      assert.ok(category.categoryname.length <= 100, category.slug)
      assert.equal(category.isactive, true)
    }
  })

  test('every category has at least 12 products, 190+ in total', () => {
    assert.ok(CATALOG_PRODUCTS.length >= 190, String(CATALOG_PRODUCTS.length))
    for (const slug of EXPECTED_SLUGS) {
      const count = CATALOG_PRODUCTS.filter((p) => p.categorySlug === slug).length
      assert.ok(count >= 12, `${slug} has ${count}`)
    }
  })

  test('product slugs are unique and URL-safe', () => {
    const slugs = CATALOG_PRODUCTS.map((p) => p.slug)
    assert.equal(new Set(slugs).size, slugs.length)
    for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  test('prices, discounts, ratings and stock are consistent', () => {
    for (const product of CATALOG_PRODUCTS) {
      assert.ok(product.price > 0, product.slug)
      assert.ok(product.oldprice > product.price, product.slug)
      const expected = Math.round(((product.oldprice - product.price) / product.oldprice) * 100)
      assert.ok(Math.abs(product.discountpercent - expected) <= 1, product.slug)
      assert.ok(product.starrating >= 3.8 && product.starrating <= 4.9, product.slug)
      assert.ok(product.ratingscount > 0, product.slug)
      assert.ok(product.stock >= 5 && product.stock <= 500, product.slug)
      assert.ok(product.productname.length <= 150, product.slug)
      assert.ok(product.keyfeatures.length >= 3, product.slug)
      assert.ok(product.description.length > 0, product.slug)
      assert.ok(product.productdetails.length > 0, product.slug)
    }
  })

  test('no external image URLs are seeded (UI maps category art)', () => {
    for (const product of CATALOG_PRODUCTS) {
      assert.ok(!product.imageurl, product.slug)
    }
  })

  test('validateCatalog reports no problems', () => {
    assert.deepEqual(validateCatalog(), [])
  })
})
