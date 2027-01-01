// Unit tests for deterministic order tracking (src/lib/tracking.ts).
import assert from 'node:assert/strict'
import test, { describe } from 'node:test'
import {
  buildTracking,
  nextOrderStatus,
  trackingIdForOrderNumber,
  trackingStatusForOrderStatus,
} from '@/lib/tracking'

const CREATED = new Date('2027-01-01T10:00:00.000Z')

function order(status: string, extra: Record<string, unknown> = {}) {
  return {
    orderNumber: 'AGD-20270101-AB12C',
    status,
    created_at: CREATED,
    deliverySlot: 'Standard delivery',
    ...extra,
  }
}

describe('trackingStatusForOrderStatus', () => {
  test('maps stored order statuses to tracking stages', () => {
    assert.equal(trackingStatusForOrderStatus('pending_payment'), 'placed')
    assert.equal(trackingStatusForOrderStatus('payment_failed'), 'placed')
    assert.equal(trackingStatusForOrderStatus('paid'), 'confirmed')
    assert.equal(trackingStatusForOrderStatus('confirmed'), 'confirmed')
    assert.equal(trackingStatusForOrderStatus('packed'), 'packed')
    assert.equal(trackingStatusForOrderStatus('shipped'), 'shipped')
    assert.equal(trackingStatusForOrderStatus('out_for_delivery'), 'out_for_delivery')
    assert.equal(trackingStatusForOrderStatus('delivered'), 'delivered')
    assert.equal(trackingStatusForOrderStatus('cancelled'), 'cancelled')
  })
})

describe('buildTracking', () => {
  test('tracking id is deterministic from the order number', () => {
    assert.equal(trackingIdForOrderNumber('AGD-20270101-AB12C'), 'AGDTRK-20270101-AB12C')
    assert.equal(buildTracking(order('confirmed')).trackingId, 'AGDTRK-20270101-AB12C')
    assert.equal(buildTracking(order('confirmed')).carrier, 'Angaadi Logistics')
  })

  test('confirmed order completes placed + confirmed only', () => {
    const tracking = buildTracking(order('confirmed'))
    assert.equal(tracking.currentStatus, 'confirmed')
    assert.deepEqual(
      tracking.history.map((h) => [h.status, h.completed, h.at]),
      [
        ['placed', true, '2027-01-01T10:00:00.000Z'],
        ['confirmed', true, '2027-01-01T11:00:00.000Z'],
        ['packed', false, null],
        ['shipped', false, null],
        ['out_for_delivery', false, null],
        ['delivered', false, null],
      ]
    )
    assert.equal(tracking.deliveredAt, null)
  })

  test('unpaid order is only placed', () => {
    const tracking = buildTracking(order('pending_payment'))
    assert.equal(tracking.currentStatus, 'placed')
    assert.equal(tracking.history.filter((h) => h.completed).length, 1)
  })

  test('delivered order completes every stage with offset timestamps', () => {
    const tracking = buildTracking(order('delivered'))
    assert.equal(tracking.currentStatus, 'delivered')
    assert.ok(tracking.history.every((h) => h.completed && h.at))
    assert.equal(tracking.deliveredAt, '2027-01-05T10:00:00.000Z') // +96h
  })

  test('estimated delivery is created + 4 days, + 2 for priority', () => {
    assert.equal(buildTracking(order('confirmed')).estimatedDeliveryDate, '2027-01-05T10:00:00.000Z')
    assert.equal(
      buildTracking(order('confirmed', { deliverySlot: 'Priority delivery' }))
        .estimatedDeliveryDate,
      '2027-01-03T10:00:00.000Z'
    )
  })

  test('cancelled order appends a cancelled entry stamped at updated_at', () => {
    const tracking = buildTracking(
      order('cancelled', { updated_at: new Date('2027-01-02T09:30:00.000Z') })
    )
    assert.equal(tracking.currentStatus, 'cancelled')
    const last = tracking.history[tracking.history.length - 1]
    assert.deepEqual([last.status, last.completed, last.at], [
      'cancelled',
      true,
      '2027-01-02T09:30:00.000Z',
    ])
    assert.equal(tracking.history[0].completed, true)
    assert.equal(tracking.history[1].completed, false)
  })
})

describe('nextOrderStatus', () => {
  test('advances confirmed through to delivered, then stops', () => {
    assert.equal(nextOrderStatus('confirmed'), 'packed')
    assert.equal(nextOrderStatus('paid'), 'packed')
    assert.equal(nextOrderStatus('packed'), 'shipped')
    assert.equal(nextOrderStatus('shipped'), 'out_for_delivery')
    assert.equal(nextOrderStatus('out_for_delivery'), 'delivered')
    assert.equal(nextOrderStatus('delivered'), null)
    assert.equal(nextOrderStatus('cancelled'), null)
    assert.equal(nextOrderStatus('pending_payment'), null)
  })
})
