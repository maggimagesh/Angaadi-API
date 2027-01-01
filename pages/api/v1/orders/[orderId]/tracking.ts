import type { NextApiRequest, NextApiResponse } from 'next'
import { withAuth } from '@/middleware/auth'
import { serializeBigInt } from '@/utils/serialize'
import { OrderService } from '@/services/orderService'

/**
 * Order tracking for the signed-in owner.
 *
 * GET  -> { tracking, order } where tracking is derived from the order row
 *         (see src/lib/tracking.ts) and order is a compact summary.
 * POST { action: 'advance' } moves fulfilment one step forward
 *         (confirmed -> packed -> shipped -> out_for_delivery -> delivered).
 *         This is a demo/admin progression so the tracking UI can be shown
 *         end to end; there is no warehouse system behind it yet.
 * POST { action: 'cancel' } cancels the order and restores stock.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = (req as any).user as { sub: string }
  const { orderId } = req.query
  const service = new OrderService()

  if (!orderId || typeof orderId !== 'string') {
    return res.status(400).json({ error: 'orderId parameter is required' })
  }

  try {
    if (req.method === 'GET') {
      const order = await service.getOrder(user.sub, orderId)
      return res.status(200).json(serializeBigInt({ tracking: order.tracking, order }))
    }

    if (req.method === 'POST') {
      const { action } = req.body || {}
      if (action !== 'advance' && action !== 'cancel') {
        return res.status(400).json({ error: "action must be 'advance' or 'cancel'" })
      }
      const order =
        action === 'advance'
          ? await service.advanceOrder(user.sub, orderId)
          : await service.cancelOrder(user.sub, orderId)
      return res.status(200).json(serializeBigInt({ tracking: order.tracking, order }))
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error: any) {
    const message = error?.message || 'Internal server error'
    const code =
      message === 'Order not found'
        ? 404
        : message.startsWith('Invalid') ||
            message.startsWith('Order cannot') ||
            message.startsWith('Delivered orders') ||
            message.startsWith('Order status changed')
          ? 409
          : 500
    return res.status(code).json({ error: message })
  }
}

export default withAuth(handler)
