import type { NextApiRequest, NextApiResponse } from 'next'
import { ProductService } from '@/services/productService'
import { serializeBigInt } from '@/utils/serialize'
import { withCORS } from '@/middleware/cors'

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    // Accept either { categoryid: number } or { slug: string }; slug "all" is every shelf.
    const { categoryid, slug } = req.body || {}
    const productService = new ProductService()

    if (typeof slug === 'string' && slug.trim()) {
      const products = await productService.getProductsByCategorySlug(slug.trim())
      return res.status(200).json(serializeBigInt({ products }))
    }

    if (!categoryid || typeof categoryid !== 'number') {
      return res.status(400).json({ error: 'Invalid category ID' })
    }

    const products = await productService.getProductsByCategoryId(categoryid)
    return res.status(200).json(serializeBigInt({ products }))
  } catch (error: any) {
    const code = error?.message === 'Category not found' ? 404 : 500
    return res.status(code).json({ error: error.message })
  }
}

export default withCORS(handler)
