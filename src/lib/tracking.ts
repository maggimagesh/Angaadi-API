// Pure order-tracking derivation. There is no shipment table yet, so the
// tracking view is derived deterministically from the order row itself:
// status maps to a tracking stage, and history timestamps are fixed offsets
// from created_at. The UI implements identical rules; keep them in sync.

export const TRACKING_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
] as const

export type TrackingStatus = (typeof TRACKING_STATUSES)[number] | 'cancelled'

export const TRACKING_LABELS: Record<TrackingStatus, string> = {
  placed: 'Order placed',
  confirmed: 'Order confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

/** Hours after created_at at which each stage is stamped in the history. */
const STAGE_OFFSET_HOURS: Record<(typeof TRACKING_STATUSES)[number], number> = {
  placed: 0,
  confirmed: 1,
  packed: 6,
  shipped: 24,
  out_for_delivery: 72,
  delivered: 96,
}

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/**
 * Map the stored order status to a tracking stage.
 * pending_payment is an unpaid placed order; paid means confirmed.
 * payment_failed never got confirmed, so it stays at placed.
 */
export function trackingStatusForOrderStatus(status: string): TrackingStatus {
  switch (status) {
    case 'pending_payment':
    case 'payment_failed':
      return 'placed'
    case 'paid':
    case 'confirmed':
      return 'confirmed'
    case 'packed':
    case 'shipped':
    case 'out_for_delivery':
    case 'delivered':
    case 'cancelled':
      return status
    default:
      return 'placed'
  }
}

/** Next order status for the demo advance flow, or null when terminal. */
export function nextOrderStatus(status: string): string | null {
  switch (status) {
    case 'paid':
    case 'confirmed':
      return 'packed'
    case 'packed':
      return 'shipped'
    case 'shipped':
      return 'out_for_delivery'
    case 'out_for_delivery':
      return 'delivered'
    default:
      return null
  }
}

export interface TrackingHistoryEntry {
  status: TrackingStatus
  label: string
  at: string | null
  completed: boolean
}

export interface OrderTracking {
  trackingId: string
  carrier: string
  currentStatus: TrackingStatus
  estimatedDeliveryDate: string
  deliveredAt: string | null
  history: TrackingHistoryEntry[]
}

export interface TrackableOrder {
  orderNumber: string
  status: string
  created_at: Date | string
  deliverySlot?: string | null
  updated_at?: Date | string | null
}

/** Deterministic tracking id, e.g. AGD-20270101-AB12C -> AGDTRK-20270101-AB12C. */
export function trackingIdForOrderNumber(orderNumber: string): string {
  const suffix = orderNumber.replace(/^AGD-?/i, '')
  return `AGDTRK-${suffix}`
}

function isPrioritySlot(deliverySlot?: string | null): boolean {
  return !!deliverySlot && /priority/i.test(deliverySlot)
}

export function buildTracking(order: TrackableOrder): OrderTracking {
  const created = new Date(order.created_at)
  const currentStatus = trackingStatusForOrderStatus(order.status)
  const cancelled = currentStatus === 'cancelled'
  const currentIndex = cancelled ? -1 : TRACKING_STATUSES.indexOf(currentStatus as never)

  const history: TrackingHistoryEntry[] = TRACKING_STATUSES.map((stage, index) => {
    // A cancelled order only ever completed "placed" (and "confirmed" is
    // unknowable after the fact), so stamp placed and leave the rest open.
    const completed = cancelled ? stage === 'placed' : index <= currentIndex
    return {
      status: stage,
      label: TRACKING_LABELS[stage],
      at: completed
        ? new Date(created.getTime() + STAGE_OFFSET_HOURS[stage] * HOUR_MS).toISOString()
        : null,
      completed,
    }
  })

  if (cancelled) {
    const cancelledAt = order.updated_at ? new Date(order.updated_at) : null
    history.push({
      status: 'cancelled',
      label: TRACKING_LABELS.cancelled,
      at: cancelledAt && !Number.isNaN(cancelledAt.getTime()) ? cancelledAt.toISOString() : null,
      completed: true,
    })
  }

  const estimateDays = isPrioritySlot(order.deliverySlot) ? 2 : 4
  const estimatedDeliveryDate = new Date(created.getTime() + estimateDays * DAY_MS).toISOString()

  const deliveredEntry = history.find((entry) => entry.status === 'delivered')

  return {
    trackingId: trackingIdForOrderNumber(order.orderNumber),
    carrier: 'Angaadi Logistics',
    currentStatus,
    estimatedDeliveryDate,
    deliveredAt: currentStatus === 'delivered' ? deliveredEntry?.at ?? null : null,
    history,
  }
}

/** Attach the derived tracking object to an order row for API responses. */
export function withTracking<T extends TrackableOrder>(order: T): T & { tracking: OrderTracking } {
  return { ...order, tracking: buildTracking(order) }
}
