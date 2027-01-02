import prisma from '@/lib/prisma'
import { currentCategorySlug } from '@/lib/categorySlugs'

export interface Product {
  id: number
  categoryname: string
  description: string
  slug: string | null
  badge: string | null
  imageurl: string | null
  displayorder: number | null
  isactive: boolean | null
  icon: string | null
  productcount: number | null
  created_at: Date | null
  updated_at: Date | null
}

export class ProductService {
  async getAllProducts(): Promise<Product[]> {
    return await prisma.categories.findMany({
      where: {
        isactive: true
      },
      orderBy: [
        {
          displayorder: 'asc'
        },
        {
          created_at: 'desc'
        }
      ]
    })
  }

  async getProductById(productIdParam: string): Promise<Product> {
    let productId: number
    try {
      productId = parseInt(productIdParam)
      if (isNaN(productId)) {
        throw new Error('Invalid product ID')
      }
    } catch (_e) {
      throw new Error('Invalid product ID')
    }

    const product = await prisma.categories.findUnique({
      where: { id: productId },
    })
    
    if (!product) {
      throw new Error('Product not found')
    }
    
    return product
  }

  async getProductsByCategoryId(categoryId: number) {
    const products = await prisma.productsdata.findMany({
      where: {
        categoryid: categoryId,
        isactive: true
      },
      orderBy: {
        brand: 'asc'
      }
    })

    return products
  }

  /** Every active product, shelf by shelf. */
  async getCatalogue() {
    return prisma.productsdata.findMany({
      where: { isactive: true },
      orderBy: [{ categoryid: 'asc' }, { id: 'asc' }],
    })
  }

  async getProductsByCategorySlug(slug: string) {
    if (slug === 'all') return this.getCatalogue()
    const category = await prisma.categories.findUnique({ where: { slug: currentCategorySlug(slug) } })
    if (!category) {
      throw new Error('Category not found')
    }
    return this.getProductsByCategoryId(category.id)
  }

  async getProductByCategoryAndProductId(categoryId: number, productId: number) {
    const product = await prisma.productsdata.findFirst({
      where: {
        id: productId,
        categoryid: categoryId,
        isactive: true
      },
      include: {
        categories: true,
        specifications: true
      }
    })

    return product
  }

  async updateStock(productIdParam: string, quantityChange: number) {
    let productId: number
    try {
      productId = parseInt(productIdParam)
      if (isNaN(productId)) {
        throw new Error('Invalid product ID')
      }
    } catch (_e) {
      throw new Error('Invalid product ID')
    }

    if (isNaN(quantityChange)) {
      throw new Error('Invalid quantity change')
    }

    const product = await prisma.productsdata.findUnique({
      where: { id: productId },
    })
    
    if (!product) {
      throw new Error('Product not found')
    }

    const currentStock = product.stock ?? 0
    const newStock = currentStock + quantityChange

    if (newStock < 0) {
      throw new Error('Stock cannot be reduced below 0')
    }

    const updatedProduct = await prisma.productsdata.update({
      where: { id: productId },
      data: { stock: newStock }
    })

    return updatedProduct
  }
}

