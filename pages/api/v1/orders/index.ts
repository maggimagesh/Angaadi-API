import type { NextApiRequest, NextApiResponse } from 'next'
import { withAuth } from '@/middleware/auth'
import { serializeBigInt } from '@/utils/serialize'
import { OrderService } from '@/services/orderService'

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = (req as any).user as { sub: string }
  const service = new OrderService()

  try {
    if (req.method === 'GET') {
      const orders = await service.listOrders(user.sub)
      return res.status(200).json(serializeBigInt({ orders }))
    }

    if (req.method === 'POST') {
      // Any client-sent deliveryFee/total is ignored: amounts are recomputed
      // server-side from the DB cart and the chosen slotId.
      const { addressId, deliverySlot, slotId, paymentMethod } = req.body || {}
      if (typeof addressId !== 'string' && typeof addressId !== 'number') {
        return res.status(400).json({ error: 'addressId is required' })
      }
      if (slotId !== undefined && typeof slotId !== 'string') {
        return res.status(400).json({ error: 'slotId must be a string' })
      }
      const order = await service.createOrder(user.sub, {
        addressId: String(addressId),
        deliverySlot: typeof deliverySlot === 'string' ? deliverySlot : undefined,
        slotId,
        paymentMethod: typeof paymentMethod === 'string' ? paymentMethod : undefined,
      })
      return res.status(201).json(serializeBigInt({ order }))
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error: any) {
    const message = error?.message || 'Internal server error'
    const isClientError =
      message === 'Address not found' ||
      message === 'Cart is empty' ||
      message.startsWith('Invalid') ||
      message.startsWith('Only ') ||
      message.endsWith('is out of stock') ||
      message.startsWith('Insufficient stock')
    return res.status(isClientError ? 400 : 500).json({ error: message })
  }
}

export default withAuth(handler)
