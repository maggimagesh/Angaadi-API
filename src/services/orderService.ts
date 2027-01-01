import prisma from '@/lib/prisma'
import {
  calculateCartSummary,
  isDeliverySlotId,
  lineTotal,
  type DeliverySlotId,
} from '@/lib/pricing'
import { nextOrderStatus, withTracking } from '@/lib/tracking'
import { CartService } from './cartService'

export interface CreateOrderInput {
  addressId: string
  /** Human-readable slot label kept on the order, e.g. "Evening delivery". */
  deliverySlot?: string
  /** Slot id priced server-side: standard | evening | priority. */
  slotId?: string
  paymentMethod?: string
  /**
   * @deprecated Ignored. The delivery fee is always recomputed server-side
   * from the cart and slot; a client-supplied fee is never trusted.
   */
  deliveryFee?: number
}

const SLOT_LABELS: Record<DeliverySlotId, string> = {
  standard: 'Standard delivery',
  evening: 'Evening delivery',
  priority: 'Priority delivery',
}

function toBigInt(id: string, label = 'id'): bigint {
  try {
    return BigInt(id)
  } catch {
    throw new Error(`Invalid ${label}`)
  }
}

function generateOrderNumber(): string {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `AGD-${stamp}-${rand}`
}

const ORDER_INCLUDE = {
  items: true,
  address: true,
} as const

/** Resolve the priced slot: explicit slotId wins, else infer from the label. */
function resolveSlot(input: CreateOrderInput): { slotId: DeliverySlotId; label: string } {
  if (input.slotId !== undefined) {
    if (!isDeliverySlotId(input.slotId)) {
      throw new Error('Invalid slotId: expected standard, evening or priority')
    }
    const label = input.deliverySlot || SLOT_LABELS[input.slotId]
    // Tracking ETA reads the stored label, so keep the slot name in it.
    const withSlot = new RegExp(input.slotId, 'i').test(label)
      ? label
      : `${label} (${SLOT_LABELS[input.slotId]})`
    return { slotId: input.slotId, label: withSlot }
  }
  const label = input.deliverySlot || SLOT_LABELS.standard
  if (/priority/i.test(label)) return { slotId: 'priority', label }
  if (/evening/i.test(label)) return { slotId: 'evening', label }
  return { slotId: 'standard', label }
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

async function restoreStock(tx: Tx, items: { productId: number | null; quantity: number }[]) {
  for (const item of items) {
    if (item.productId == null) continue
    await tx.productsdata.updateMany({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    })
  }
}

export class OrderService {
  private cartService = new CartService()

  async createOrder(userIdStr: string, input: CreateOrderInput) {
    const userId = toBigInt(userIdStr, 'user id')
    const addressId = toBigInt(input.addressId, 'address id')
    const { slotId, label } = resolveSlot(input)
    const paymentMethod = (input.paymentMethod || 'razorpay').toLowerCase()
    const isCod = paymentMethod === 'cod'

    const address = await prisma.address.findFirst({ where: { id: addressId, userId } })
    if (!address) throw new Error('Address not found')

    const order = await prisma.$transaction(async (tx) => {
      const cartItems = await tx.cart.findMany({
        where: { userId },
        include: { productsdata: true },
        orderBy: { created_at: 'desc' },
      })
      const lines = cartItems.filter((i) => i.productsdata)
      if (!lines.length) throw new Error('Cart is empty')

      // Validate stock for every line before reserving any of it.
      for (const line of lines) {
        const product = line.productsdata!
        const quantity = line.productCount ?? 1
        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error(`Invalid quantity for "${product.productname}"`)
        }
        if (quantity > (product.stock ?? 0)) {
          throw new Error(
            (product.stock ?? 0) > 0
              ? `Only ${product.stock} unit(s) of "${product.productname}" in stock`
              : `"${product.productname}" is out of stock`
          )
        }
      }

      // Totals are recomputed from the DB cart; client amounts are ignored.
      const summary = calculateCartSummary(
        lines.map((line) => ({
          price: Number(line.productsdata!.price as any),
          oldprice: line.productsdata!.oldprice
            ? Number(line.productsdata!.oldprice as any)
            : null,
          quantity: line.productCount ?? 1,
          freedelivery: !!line.productsdata!.freedelivery,
        })),
        slotId
      )

      // Reserve stock race-safely: the decrement only lands if enough remains.
      for (const line of lines) {
        const quantity = line.productCount ?? 1
        const reserved = await tx.productsdata.updateMany({
          where: { id: line.productId!, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        })
        if (reserved.count !== 1) {
          throw new Error(`Insufficient stock for "${line.productsdata!.productname}"`)
        }
      }

      const created = await tx.orders.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          addressId,
          // COD is confirmed immediately; prepaid waits for payment with
          // stock already reserved.
          status: isCod ? 'confirmed' : 'pending_payment',
          subtotal: summary.subtotal,
          deliveryFee: summary.deliveryFee,
          tax: summary.taxIncluded,
          total: summary.total,
          deliverySlot: label,
          paymentMethod,
          paymentStatus: 'pending',
          items: {
            create: lines.map((line) => {
              const product = line.productsdata!
              const quantity = line.productCount ?? 1
              return {
                productId: product.id,
                productName: product.productname,
                productImage: product.imageurl,
                price: product.price as any,
                quantity,
                total: lineTotal({ price: Number(product.price as any), quantity }),
              }
            }),
          },
        },
        include: ORDER_INCLUDE,
      })

      if (isCod) {
        await tx.cart.deleteMany({ where: { userId } })
      }

      return created
    })

    return withTracking(order)
  }

  async listOrders(userIdStr: string) {
    const userId = toBigInt(userIdStr, 'user id')
    const orders = await prisma.orders.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { created_at: 'desc' },
    })
    return orders.map((order) => withTracking(order))
  }

  async getOrder(userIdStr: string, orderIdOrNumber: string) {
    const userId = toBigInt(userIdStr, 'user id')
    const isNumeric = /^\d+$/.test(orderIdOrNumber)
    const order = await prisma.orders.findFirst({
      where: isNumeric
        ? { id: BigInt(orderIdOrNumber), userId }
        : { orderNumber: orderIdOrNumber, userId },
      include: ORDER_INCLUDE,
    })
    if (!order) throw new Error('Order not found')
    return withTracking(order)
  }

  /** Internal lookup used by the payment service — not scoped to a user id. */
  async getOrderById(orderId: bigint) {
    const order = await prisma.orders.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE })
    if (!order) throw new Error('Order not found')
    return withTracking(order)
  }

  async markAwaitingPayment(orderId: bigint, gatewayOrderId: string) {
    return prisma.orders.update({
      where: { id: orderId },
      data: { gatewayOrderId, paymentStatus: 'pending', updated_at: new Date() },
    })
  }

  async markPaid(orderId: bigint, gatewayPaymentId: string) {
    const order = await prisma.orders.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        paymentStatus: 'completed',
        gatewayPaymentId,
        updated_at: new Date(),
      },
      include: ORDER_INCLUDE,
    })
    await this.cartService.clearCart(String(order.userId))
    return withTracking(order)
  }

  /**
   * Mark a prepaid order's payment as failed and release its reserved stock.
   * Idempotent: only a still-pending_payment order transitions (and restores
   * stock) — repeat calls return the order unchanged.
   */
  async markFailed(orderId: bigint) {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.orders.findUnique({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      })
      if (!existing) throw new Error('Order not found')
      if (existing.status !== 'pending_payment') return existing

      const updated = await tx.orders.updateMany({
        where: { id: orderId, status: 'pending_payment' },
        data: { status: 'payment_failed', paymentStatus: 'failed', updated_at: new Date() },
      })
      if (updated.count === 1) {
        await restoreStock(tx, existing.items)
      }
      return tx.orders.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE })
    })
    return withTracking(order!)
  }

  /**
   * Cancel an order the user owns, restoring reserved stock. Delivered
   * orders cannot be cancelled; cancelling twice is a no-op. A completed
   * payment moves to refund_pending (no gateway refund is issued here).
   */
  async cancelOrder(userIdStr: string, orderIdOrNumber: string) {
    const userId = toBigInt(userIdStr, 'user id')
    const isNumeric = /^\d+$/.test(orderIdOrNumber)

    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.orders.findFirst({
        where: isNumeric
          ? { id: BigInt(orderIdOrNumber), userId }
          : { orderNumber: orderIdOrNumber, userId },
        include: ORDER_INCLUDE,
      })
      if (!existing) throw new Error('Order not found')
      if (existing.status === 'cancelled') return existing
      if (existing.status === 'delivered') {
        throw new Error('Delivered orders cannot be cancelled')
      }

      const paymentStatus =
        existing.paymentStatus === 'completed'
          ? 'refund_pending'
          : existing.paymentStatus === 'failed'
            ? 'failed'
            : 'cancelled'

      const updated = await tx.orders.updateMany({
        where: { id: existing.id, status: existing.status },
        data: { status: 'cancelled', paymentStatus, updated_at: new Date() },
      })
      if (updated.count !== 1) throw new Error('Order status changed; please retry')

      // payment_failed already released its stock in markFailed.
      if (existing.status !== 'payment_failed') {
        await restoreStock(tx, existing.items)
      }

      return tx.orders.findUnique({ where: { id: existing.id }, include: ORDER_INCLUDE })
    })
    return withTracking(order!)
  }

  /**
   * Demo/admin fulfilment progression for the tracking UI:
   * confirmed/paid -> packed -> shipped -> out_for_delivery -> delivered.
   * Owner-only; there is no warehouse system behind this yet.
   */
  async advanceOrder(userIdStr: string, orderIdOrNumber: string) {
    const existing = await this.getOrder(userIdStr, orderIdOrNumber)
    const next = nextOrderStatus(existing.status)
    if (!next) {
      throw new Error(`Order cannot be advanced from status "${existing.status}"`)
    }
    const updated = await prisma.orders.updateMany({
      where: { id: existing.id, status: existing.status },
      data: { status: next, updated_at: new Date() },
    })
    if (updated.count !== 1) throw new Error('Order status changed; please retry')
    return this.getOrder(userIdStr, orderIdOrNumber)
  }
}
