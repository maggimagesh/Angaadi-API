// Pure cart/order pricing rules (INR). The UI implements identical rules;
// keep this module and the UI copy in sync.
//
// - Prices are GST-inclusive: the 18% tax component is reported, never added.
// - Every money field is rounded half-up to 2 decimals (paise).
// - Free delivery at/above the threshold, or when every item ships free;
//   delivery slots add a fee on top of the base delivery charge.

export const FREE_DELIVERY_THRESHOLD = 499
export const BASE_DELIVERY_FEE = 49
export const GST_RATE = 0.18

export const SLOT_FEES = {
  standard: 0,
  evening: 40,
  priority: 120,
} as const

export type DeliverySlotId = keyof typeof SLOT_FEES

export const DELIVERY_SLOT_IDS = Object.keys(SLOT_FEES) as DeliverySlotId[]

export function isDeliverySlotId(value: unknown): value is DeliverySlotId {
  return typeof value === 'string' && value in SLOT_FEES
}

/** Round half-up to 2 decimals (paise), tolerant of float noise like 1.005. */
export function round2(value: number): number {
  const scaled = value * 100
  // Nudge by a tiny epsilon so exact halves stored slightly low (e.g.
  // 2.675 * 100 = 267.49999...) still round up.
  const nudged = scaled + (scaled >= 0 ? 1e-9 : -1e-9)
  return Math.round(nudged) / 100
}

export interface PricingItem {
  price: number
  oldprice?: number | null
  quantity: number
  freedelivery?: boolean | null
}

export interface CartSummary {
  itemCount: number
  subtotal: number
  youSave: number
  mrpTotal: number
  deliveryBase: number
  slotId: DeliverySlotId
  slotFee: number
  deliveryFee: number
  /** GST already included in the prices (reported, not added). */
  taxIncluded: number
  /** Back-compat alias of taxIncluded. */
  tax: number
  total: number
  freeDeliveryThreshold: number
  amountToFreeDelivery: number
}

export function lineTotal(item: PricingItem): number {
  return round2(item.price * item.quantity)
}

export function lineSavings(item: PricingItem): number {
  const old = item.oldprice ?? item.price
  return round2(Math.max(0, old - item.price) * item.quantity)
}

/** Whole-percent discount of price vs oldprice; 0 when there is no saving. */
export function discountPercent(price: number, oldprice?: number | null): number {
  if (!oldprice || oldprice <= price || oldprice <= 0) return 0
  return Math.round(((oldprice - price) / oldprice) * 100)
}

export function calculateCartSummary(
  items: PricingItem[],
  slotId: DeliverySlotId = 'standard'
): CartSummary {
  const slotFee = SLOT_FEES[slotId] ?? SLOT_FEES.standard
  const empty = items.length === 0

  const subtotal = round2(items.reduce((sum, item) => sum + lineTotal(item), 0))
  const youSave = round2(items.reduce((sum, item) => sum + lineSavings(item), 0))
  const mrpTotal = round2(subtotal + youSave)

  const allFreeDelivery = !empty && items.every((item) => !!item.freedelivery)
  const deliveryBase =
    empty || subtotal >= FREE_DELIVERY_THRESHOLD || allFreeDelivery ? 0 : BASE_DELIVERY_FEE
  const deliveryFee = empty ? 0 : round2(deliveryBase + slotFee)

  // Prices already include 18% GST; extract the included component.
  const taxIncluded = round2(subtotal - subtotal / (1 + GST_RATE))
  const total = round2(subtotal + deliveryFee)

  return {
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    youSave,
    mrpTotal,
    deliveryBase,
    slotId,
    slotFee,
    deliveryFee,
    taxIncluded,
    tax: taxIncluded,
    total,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    amountToFreeDelivery: round2(Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)),
  }
}
