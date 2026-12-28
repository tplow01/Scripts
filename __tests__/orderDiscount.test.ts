import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import type { AdminOrder } from '@/lib/admin/types'
import { orderTable, orderTableText } from '@/lib/server/emails/layout'
import { rowToOrder } from '@/lib/server/orders.repo'

const baseOrder = (discount: number): AdminOrder => ({
  id: 'SCR-2001',
  customer: { name: 'Fan', email: 'fan@example.com', phone: '', address: [] },
  lineItems: [{ productName: '"ANXIETY" — White', size: 'M', qty: 1, unitPrice: 44 }],
  subtotal: 44,
  shipping: 0,
  discount,
  total: 44 - discount,
  date: '2026-09-27',
  status: 'paid',
  paymentStatus: 'paid',
  timeline: { placedAt: '2026-09-27T10:00:00Z', makingAt: null, shippedAt: null, deliveredAt: null },
})

describe('order discount', () => {
  it('shows no Discount row when there is no discount', () => {
    expect(orderTable(baseOrder(0))).not.toContain('Discount')
    expect(orderTableText(baseOrder(0))).not.toContain('Discount')
  })

  it('shows the Discount row and the reduced total when a code was used', () => {
    const order = baseOrder(4.4)
    expect(orderTable(order)).toContain('Discount')
    expect(orderTable(order)).toContain('-$4.40')
    expect(orderTable(order)).toContain('$39.60')
    expect(orderTableText(order)).toContain('Discount')
    expect(orderTableText(order)).toContain('$39.60')
  })

  it('reads the discount column back, and treats a row from before the migration as zero', () => {
    const row = {
      id: 'SCR-1', customer_name: 'a', customer_email: 'a@b.c', customer_phone: '', address: [],
      ship_to_name: null, subtotal: '44.00', shipping: 0, total: '39.60', discount: '4.40',
      status: 'paid' as const, payment_status: 'paid' as const, placed_at: '2026-09-27T10:00:00Z',
      making_at: null, shipped_at: null, delivered_at: null,
    }
    expect(rowToOrder(row).discount).toBe(4.4)
    const { discount: _omit, ...old } = row
    void _omit
    expect(rowToOrder(old).discount).toBe(0)
  })
})
