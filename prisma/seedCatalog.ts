// Catalogue seed: upserts the 16 categories and 200+ products from
// prisma/catalogSeedData.ts. Idempotent — safe to re-run; rows are matched
// by slug and updated in place, and each category's productcount is
// refreshed from the actual product rows.
//
// Usage:
//   npm run seed:catalog:dry   validate + print counts, no database needed
//   npm run seed:catalog       upsert into DATABASE_URL / DIRECT_URL
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, validateCatalog } from './catalogSeedData.ts'
import { CATEGORY_IDS } from '../src/lib/categorySlugs.ts'
import { categoryImageName, productImageName, siteImageUrl } from '../src/lib/siteImages.ts'

const dryRun = process.argv.includes('--dry-run')

function printCounts() {
  const perCategory = new Map<string, number>()
  for (const product of CATALOG_PRODUCTS) {
    perCategory.set(product.categorySlug, (perCategory.get(product.categorySlug) ?? 0) + 1)
  }
  for (const category of CATALOG_CATEGORIES) {
    console.log(`  ${category.slug}: ${perCategory.get(category.slug) ?? 0} products`)
  }
  console.log(`Total: ${CATALOG_CATEGORIES.length} categories, ${CATALOG_PRODUCTS.length} products`)
}

async function main() {
  const problems = validateCatalog()
  if (problems.length) {
    console.error('Catalogue seed data is invalid:')
    for (const problem of problems) console.error(`  - ${problem}`)
    process.exit(1)
  }

  if (dryRun) {
    console.log('Dry run — catalogue data is valid, no database writes:')
    printCounts()
    return
  }

  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set. Set DATABASE_URL (and DIRECT_URL) before seeding.')
    process.exit(1)
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.error('NEXT_PUBLIC_SUPABASE_URL is not set. Product pictures are addressed from it.')
    process.exit(1)
  }

  // Imported lazily so --dry-run works before `prisma generate` has run.
  const { PrismaClient } = await import('@prisma/client')
  const prisma = new PrismaClient()
  try {
    const categoryIdBySlug = new Map<string, number>()

    for (const category of CATALOG_CATEGORIES) {
      const data = {
        categoryname: category.categoryname,
        description: category.description,
        badge: category.badge,
        displayorder: category.displayorder,
        icon: category.icon,
        isactive: category.isactive,
        imageurl: siteImageUrl(`daybreak/${categoryImageName(category.slug)}.webp`),
        updated_at: new Date(),
      }
      const row = await prisma.categories.upsert({
        where: { slug: category.slug },
        update: data,
        create: { ...data, id: CATEGORY_IDS[category.slug], slug: category.slug },
      })
      categoryIdBySlug.set(category.slug, row.id)
    }
    // Ids were given, not drawn, so move the sequence past them.
    await prisma.$executeRaw`select setval('products_id_seq', (select max(id) from public.categories))`
    console.log(`Upserted ${CATALOG_CATEGORIES.length} categories`)

    for (const product of CATALOG_PRODUCTS) {
      const data = {
        categoryid: categoryIdBySlug.get(product.categorySlug),
        productname: product.productname,
        brand: product.brand,
        description: product.description,
        badge: product.badge,
        price: product.price,
        oldprice: product.oldprice,
        discountpercent: product.discountpercent,
        starrating: product.starrating,
        ratingscount: product.ratingscount,
        stock: product.stock,
        freedelivery: product.freedelivery,
        imageurl: siteImageUrl(`daybreak/${productImageName(product)}.webp`),
        isactive: product.isactive,
        keyfeatures: product.keyfeatures,
        productdetails: product.productdetails,
        updated_at: new Date(),
      }
      await prisma.productsdata.upsert({
        where: { slug: product.slug },
        update: data,
        create: { ...data, slug: product.slug },
      })
    }
    console.log(`Upserted ${CATALOG_PRODUCTS.length} products`)

    for (const category of CATALOG_CATEGORIES) {
      const categoryId = categoryIdBySlug.get(category.slug)!
      const productcount = await prisma.productsdata.count({
        where: { categoryid: categoryId, isactive: true },
      })
      await prisma.categories.update({
        where: { id: categoryId },
        data: { productcount, updated_at: new Date() },
      })
    }

    console.log('Catalogue seed complete:')
    printCounts()
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error('Catalogue seed failed:', error)
  process.exit(1)
})
