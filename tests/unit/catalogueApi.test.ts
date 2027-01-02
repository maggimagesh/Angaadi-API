import assert from 'node:assert/strict'
import { test } from 'node:test'

/* The client needs an address to be built, but the two small tables below stand
   in for the database, so nothing connects and only our own rules run. */
process.env.DATABASE_URL = 'postgresql://unused:unused@localhost:1/unused'
const { default: prisma } = await import('@/lib/prisma')
const { ProductService } = await import('@/services/productService')

const categories = [{ id: 1, slug: 'mobiles-tablets' }, { id: 3, slug: 'tvs-appliances' }]
const products = [
  { id: 10, categoryid: 1, isactive: true },
  { id: 20, categoryid: 3, isactive: true },
  { id: 21, categoryid: 3, isactive: false },
]
const matches = (row: Record<string, unknown>, where: Record<string, unknown>) =>
  Object.entries(where).every(([k, v]) => row[k] === v)
type Query = { where: Record<string, unknown> }
Object.assign(prisma, {
  categories: { findUnique: async ({ where }: Query) => categories.find((r) => matches(r, where)) ?? null },
  productsdata: { findMany: async ({ where }: Query) => products.filter((r) => matches(r, where)) },
})

const ids = async (slug: string) => (await new ProductService().getProductsByCategorySlug(slug)).map((p) => p.id)

test('slug "all" is every active product', async () => assert.deepEqual(await ids('all'), [10, 20]))
test('a shelf by its slug, or by the slug it used to have', async () => {
  assert.deepEqual(await ids('tvs-appliances'), [20])
  assert.deepEqual(await ids('tv-and-appliances'), [20])
})
test('an unknown slug is refused', async () => {
  await assert.rejects(ids('nothing-here'), /Category not found/)
})
