import prisma from '@/lib/prisma'
import { calculateCartSummary, discountPercent, lineSavings, lineTotal } from '@/lib/pricing'

export interface AddToCartInput {
  productId: number
  quantity?: number
}

function assertValidQuantity(quantity: number, stock: number, productName: string) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Quantity must be a whole number of at least 1')
  }
  if (quantity > stock) {
    throw new Error(
      stock > 0
        ? `Only ${stock} unit(s) of "${productName}" in stock`
        : `"${productName}" is out of stock`
    )
  }
}

export class CartService {
  private toBigInt(id: string): bigint {
    try {
      return BigInt(id)
    } catch {
      throw new Error('Invalid user id')
    }
  }

  async addToCart(userIdStr: string, input: AddToCartInput) {
    const userId = this.toBigInt(userIdStr)
    const { productId, quantity = 1 } = input

    if (!Number.isInteger(productId) || productId <= 0) throw new Error('Invalid productId')
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Quantity must be a whole number of at least 1')
    }

    const product = await prisma.productsdata.findUnique({ where: { id: productId } })
    if (!product || product.isactive === false) throw new Error('Product not found')

    const existing = await prisma.cart.findFirst({ where: { userId, productId } })
    const nextQuantity = (existing?.productCount ?? 0) + quantity
    assertValidQuantity(nextQuantity, product.stock ?? 0, product.productname)

    if (existing) {
      await prisma.cart.update({
        where: { id: existing.id },
        data: { productCount: nextQuantity },
      })
    } else {
      await prisma.cart.create({
        data: { userId, productId, productCount: quantity },
      })
    }

    return this.getCart(userIdStr)
  }

  /** Set a cart line to an exact quantity; quantity 0 removes the line. */
  async setQuantity(userIdStr: string, productId: number, quantity: number) {
    const userId = this.toBigInt(userIdStr)

    if (!Number.isInteger(productId) || productId <= 0) throw new Error('Invalid productId')
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error('Quantity must be a whole number of at least 0')
    }

    const existing = await prisma.cart.findFirst({ where: { userId, productId } })

    if (quantity === 0) {
      if (!existing) throw new Error('Cart item not found')
      await prisma.cart.delete({ where: { id: existing.id } })
      return this.getCart(userIdStr)
    }

    const product = await prisma.productsdata.findUnique({ where: { id: productId } })
    if (!product || product.isactive === false) throw new Error('Product not found')
    assertValidQuantity(quantity, product.stock ?? 0, product.productname)

    if (existing) {
      await prisma.cart.update({
        where: { id: existing.id },
        data: { productCount: quantity },
      })
    } else {
      await prisma.cart.create({
        data: { userId, productId, productCount: quantity },
      })
    }

    return this.getCart(userIdStr)
  }

  async clearCart(userIdStr: string) {
    const userId = this.toBigInt(userIdStr)
    await prisma.cart.deleteMany({ where: { userId } })
  }

  async deleteCartItem(userIdStr: string, productId: number) {
    const userId = this.toBigInt(userIdStr)

    if (!Number.isInteger(productId) || productId <= 0) throw new Error('Invalid productId')

    const existing = await prisma.cart.findFirst({ where: { userId, productId } })
    if (!existing) throw new Error('Cart item not found')

    await prisma.cart.delete({ where: { id: existing.id } })

    return this.getCart(userIdStr)
  }

  async getCart(userIdStr: string) {
    const userId = this.toBigInt(userIdStr)

    const items = await prisma.cart.findMany({
      where: { userId },
      include: {
        productsdata: {
          include: { categories: true },
        },
      },
      orderBy: { created_at: 'desc' },
    })

    const mapped = items
      .filter((i) => i.productsdata)
      .map((i) => {
        const p = i.productsdata!
        const qty = i.productCount ?? 1
        const price = Number(p.price as any)
        const oldprice = p.oldprice ? Number(p.oldprice as any) : null
        const pricingItem = { price, oldprice, quantity: qty, freedelivery: !!p.freedelivery }
        return {
          itemId: i.id,
          productId: p.id,
          quantity: qty,
          product: {
            id: p.id,
            name: p.productname,
            brand: p.brand,
            imageurl: p.imageurl,
            freedelivery: !!p.freedelivery,
            price: p.price,
            oldprice: p.oldprice,
            stock: p.stock ?? 0,
            discountpercent: p.discountpercent ?? discountPercent(price, oldprice),
            category: p.categories?.categoryname ?? null,
            categorySlug: p.categories?.slug ?? null,
          },
          totals: { total: lineTotal(pricingItem), youSave: lineSavings(pricingItem) },
        }
      })

    const summary = calculateCartSummary(
      mapped.map((i) => ({
        price: Number(i.product.price as any),
        oldprice: i.product.oldprice ? Number(i.product.oldprice as any) : null,
        quantity: i.quantity,
        freedelivery: i.product.freedelivery,
      })),
      'standard'
    )

    return { items: mapped, summary }
  }
}
