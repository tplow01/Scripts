import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const retrieve = vi.fn()
const createCoupon = vi.fn()
const createPromoCode = vi.fn()

vi.mock('stripe', () => {
  class FakeStripeInvalidRequestError extends Error {}
  return {
    default: class FakeStripe {
      static errors = { StripeInvalidRequestError: FakeStripeInvalidRequestError }
      coupons = { retrieve, create: createCoupon }
      promotionCodes = { create: createPromoCode }
    },
  }
})

process.env.STRIPE_SECRET_KEY = 'sk_test_fake'

type Fake = { errors: { StripeInvalidRequestError: new (m?: string) => Error } }

describe('ensureWelcomeCoupon / createWelcomePromoCode', () => {
  beforeEach(() => {
    vi.resetModules()
    retrieve.mockReset()
    createCoupon.mockReset()
    createPromoCode.mockReset()
  })

  it('reuses the coupon when it already exists', async () => {
    retrieve.mockResolvedValue({ id: 'welcome10' })
    const { ensureWelcomeCoupon } = await import('@/lib/server/stripe')
    await ensureWelcomeCoupon()
    expect(retrieve).toHaveBeenCalledWith('welcome10')
    expect(createCoupon).not.toHaveBeenCalled()
  })

  it('creates the coupon on first use', async () => {
    const Stripe = (await import('stripe')).default as unknown as Fake
    retrieve.mockRejectedValue(new Stripe.errors.StripeInvalidRequestError('No such coupon'))
    createCoupon.mockResolvedValue({ id: 'welcome10' })
    const { ensureWelcomeCoupon } = await import('@/lib/server/stripe')
    await ensureWelcomeCoupon()
    expect(createCoupon).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'welcome10', percent_off: 10, duration: 'once' }),
    )
  })

  it('survives losing a create race', async () => {
    const Stripe = (await import('stripe')).default as unknown as Fake
    retrieve
      .mockRejectedValueOnce(new Stripe.errors.StripeInvalidRequestError('No such coupon'))
      .mockResolvedValueOnce({ id: 'welcome10' })
    createCoupon.mockRejectedValue(new Stripe.errors.StripeInvalidRequestError('already exists'))
    const { ensureWelcomeCoupon } = await import('@/lib/server/stripe')
    await expect(ensureWelcomeCoupon()).resolves.toBeUndefined()
  })

  it('does not swallow other Stripe errors (bad key, network)', async () => {
    retrieve.mockRejectedValue(new Error('Invalid API Key'))
    const { ensureWelcomeCoupon } = await import('@/lib/server/stripe')
    await expect(ensureWelcomeCoupon()).rejects.toThrow('Invalid API Key')
  })

  it('creates a single-use, first-order promotion code with the given code and expiry', async () => {
    retrieve.mockResolvedValue({ id: 'welcome10' })
    createPromoCode.mockResolvedValue({ id: 'promo_1' })
    const { createWelcomePromoCode } = await import('@/lib/server/stripe')
    const expiresAt = new Date('2026-10-04T00:00:00Z')
    await createWelcomePromoCode('SCRIPTS-K7M2', expiresAt)
    expect(createPromoCode).toHaveBeenCalledWith({
      code: 'SCRIPTS-K7M2',
      promotion: { type: 'coupon', coupon: 'welcome10' },
      expires_at: Math.floor(expiresAt.getTime() / 1000),
      max_redemptions: 1,
      restrictions: { first_time_transaction: true },
    })
  })
})
