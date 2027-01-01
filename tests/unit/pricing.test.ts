// Unit tests for the shared cart/order pricing rules (src/lib/pricing.ts).
import assert from 'node:assert/strict'
import test, { describe } from 'node:test'
import {
  calculateCartSummary,
  discountPercent,
  round2,
  SLOT_FEES,
} from '@/lib/pricing'

describe('calculateCartSummary', () => {
  test('empty cart is all zeros, even with a paid slot', () => {
    const summary = calculateCartSummary([], 'priority')
    assert.equal(summary.subtotal, 0)
    assert.equal(summary.youSave, 0)
    assert.equal(summary.mrpTotal, 0)
    assert.equal(summary.deliveryBase, 0)
    assert.equal(summary.deliveryFee, 0)
    assert.equal(summary.taxIncluded, 0)
    assert.equal(summary.tax, 0)
    assert.equal(summary.total, 0)
    assert.equal(summary.freeDeliveryThreshold, 499)
    assert.equal(summary.amountToFreeDelivery, 499)
  })

  test('below the free-delivery threshold pays the base fee', () => {
    const summary = calculateCartSummary([{ price: 498.99, quantity: 1 }])
    assert.equal(summary.subtotal, 498.99)
    assert.equal(summary.deliveryBase, 49)
    assert.equal(summary.deliveryFee, 49)
    assert.equal(summary.total, 547.99)
    assert.equal(summary.amountToFreeDelivery, 0.01)
  })

  test('at the threshold delivery is free', () => {
    const summary = calculateCartSummary([{ price: 499, quantity: 1 }])
    assert.equal(summary.deliveryBase, 0)
    assert.equal(summary.deliveryFee, 0)
    assert.equal(summary.total, 499)
    assert.equal(summary.amountToFreeDelivery, 0)
  })

  test('all-free-delivery cart ships free below the threshold', () => {
    const summary = calculateCartSummary([
      { price: 100, quantity: 2, freedelivery: true },
      { price: 50, quantity: 1, freedelivery: true },
    ])
    assert.equal(summary.subtotal, 250)
    assert.equal(summary.deliveryBase, 0)
    assert.equal(summary.total, 250)
  })

  test('one non-free item below the threshold pays the base fee', () => {
    const summary = calculateCartSummary([
      { price: 100, quantity: 1, freedelivery: true },
      { price: 50, quantity: 1, freedelivery: false },
    ])
    assert.equal(summary.deliveryBase, 49)
  })

  test('slot fees stack on the base fee', () => {
    const items = [{ price: 100, quantity: 1 }]
    assert.equal(calculateCartSummary(items, 'standard').deliveryFee, 49)
    assert.equal(calculateCartSummary(items, 'evening').deliveryFee, 49 + SLOT_FEES.evening)
    assert.equal(calculateCartSummary(items, 'priority').deliveryFee, 49 + SLOT_FEES.priority)
  })

  test('slot fee still applies when base delivery is free', () => {
    const summary = calculateCartSummary([{ price: 1000, quantity: 1 }], 'evening')
    assert.equal(summary.deliveryBase, 0)
    assert.equal(summary.slotFee, 40)
    assert.equal(summary.deliveryFee, 40)
    assert.equal(summary.total, 1040)
  })

  test('GST is included in prices: reported, never added to the total', () => {
    const summary = calculateCartSummary([{ price: 1180, quantity: 1 }])
    // 1180 = 1000 + 18% GST, so the included tax component is exactly 180.
    assert.equal(summary.taxIncluded, 180)
    assert.equal(summary.tax, 180)
    assert.equal(summary.total, 1180)
  })

  test('savings and MRP total come from oldprice', () => {
    const summary = calculateCartSummary([
      { price: 800, oldprice: 1000, quantity: 2 },
      { price: 100, oldprice: 100, quantity: 1 },
      { price: 50, oldprice: 40, quantity: 3 },
    ])
    assert.equal(summary.subtotal, 1850)
    assert.equal(summary.youSave, 400)
    assert.equal(summary.mrpTotal, 2250)
  })

  test('money fields round half-up to paise', () => {
    assert.equal(round2(1.005), 1.01)
    assert.equal(round2(2.675), 2.68)
    assert.equal(round2(0.124), 0.12)
    const summary = calculateCartSummary([{ price: 33.335, oldprice: 50.005, quantity: 3 }])
    assert.equal(summary.subtotal, 100.01) // round2(100.005)
    assert.equal(summary.youSave, 50.01) // round2(16.67 * 3)
    assert.equal(summary.mrpTotal, 150.02)
  })
})

describe('discountPercent', () => {
  test('computes whole percent off', () => {
    assert.equal(discountPercent(800, 1000), 20)
    assert.equal(discountPercent(999, 1999), 50)
  })

  test('is 0 without a higher oldprice', () => {
    assert.equal(discountPercent(100, 100), 0)
    assert.equal(discountPercent(100, 90), 0)
    assert.equal(discountPercent(100, null), 0)
    assert.equal(discountPercent(100), 0)
  })
})
