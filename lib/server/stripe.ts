import 'server-only'

import Stripe from 'stripe'

/**
 * The Stripe client. `server-only` for the same reason as the database client:
 * the secret key must never reach the browser.
 */

const secret = process.env.STRIPE_SECRET_KEY

export function isStripeConfigured(): boolean {
  return Boolean(secret)
}

let cached: Stripe | null = null

export function stripe(): Stripe {
  if (!secret) {
    throw new Error(
      'Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local ' +
      '(use the sk_test_… key while developing).',
    )
  }
  if (!cached) cached = new Stripe(secret)
  return cached
}

/**
 * Stripe works in the smallest currency unit — 4400, not 44.00. Rounding here
 * rather than at each call site keeps float error out of the amount we charge.
 */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100)
}

export function fromMinorUnits(amount: number): number {
  return amount / 100
}

export const CURRENCY = 'usd'

/**
 * The one coupon every welcome code redeems against. Created on first use, so
 * adding STRIPE_SECRET_KEY is the only setup: Stripe has no "create if
 * missing" call, so we retrieve first and create on a miss. Test and live
 * Stripe accounts each get their own copy automatically.
 */
const WELCOME_COUPON_ID = 'welcome10'

export async function ensureWelcomeCoupon(): Promise<void> {
  try {
    await stripe().coupons.retrieve(WELCOME_COUPON_ID)
  } catch (err) {
    if (!(err instanceof Stripe.errors.StripeInvalidRequestError)) throw err
    try {
      await stripe().coupons.create({
        id: WELCOME_COUPON_ID,
        percent_off: 10,
        duration: 'once',
        name: 'Welcome — 10% off',
      })
    } catch (createErr) {
      // Two signups racing on a brand-new account: the loser finds it exists.
      if (!(createErr instanceof Stripe.errors.StripeInvalidRequestError)) throw createErr
      await stripe().coupons.retrieve(WELCOME_COUPON_ID)
    }
  }
}

/**
 * One single-use, first-order promotion code redeemable against the welcome
 * coupon. `code` must already be reserved in `newsletter_signups` by the
 * caller — this only makes Stripe agree the code is real.
 */
export async function createWelcomePromoCode(code: string, expiresAt: Date): Promise<void> {
  await ensureWelcomeCoupon()
  await stripe().promotionCodes.create({
    code,
    promotion: { type: 'coupon', coupon: WELCOME_COUPON_ID },
    expires_at: Math.floor(expiresAt.getTime() / 1000),
    max_redemptions: 1,
    restrictions: { first_time_transaction: true },
  })
}
