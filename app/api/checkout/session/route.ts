import type Stripe from 'stripe'

import { devOr, fail, ok } from '@/lib/server/http'
import { resolveVariants } from '@/lib/server/products.repo'
import { CURRENCY, isStripeConfigured, stripe, toMinorUnits } from '@/lib/server/stripe'
import { checkoutSessionSchema } from '@/lib/schemas/product'
import { variantTitle } from '@/lib/admin/variants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Where SCR!PTS will ship. Stripe won't let a customer choose anything else,
 * so widening this is a business decision, not a technical one.
 */
const SHIP_TO: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] = [
  'US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'DE', 'FR', 'ES', 'IT', 'NL', 'SE', 'DK', 'NO',
]

/**
 * POST — turn a cart into a Stripe Checkout Session and hand back its URL.
 *
 * The browser sends variant ids and quantities. It does NOT send prices, and
 * none would be trusted if it did: every amount below is read from the database
 * inside this handler. That is the whole reason this endpoint exists rather
 * than the client talking to Stripe directly.
 */
export async function POST(req: Request) {
  if (!isStripeConfigured()) {
    return fail(503, devOr('Payments are not configured yet.', 'Checkout is unavailable right now. Please try again shortly.'))
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'Expected a JSON body.')
  }

  const parsed = checkoutSessionSchema.safeParse(body)
  if (!parsed.success) return fail(422, 'That cart is not valid.', parsed.error.flatten())
  if (!parsed.data.items.length) return fail(422, 'Your bag is empty.')

  // One entry per variant. Two lines of the same variant would otherwise each
  // pass the stock check on their own while together overselling it.
  const totals = new Map<string, number>()
  for (const { variantId, quantity } of parsed.data.items) {
    totals.set(variantId, (totals.get(variantId) ?? 0) + quantity)
  }
  const wanted = [...totals].map(([variantId, quantity]) => ({ variantId, quantity }))
  const found = await resolveVariants(wanted.map((i) => i.variantId))
  const byVariantId = new Map(found.map((f) => [f.variantId, f.product]))

  const origin = req.headers.get('origin') ?? new URL(req.url).origin

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = []

  for (const { variantId, quantity } of wanted) {
    const product = byVariantId.get(variantId)
    const variant = product?.variants.find((v) => v.id === variantId)
    if (!product || !variant) {
      return fail(409, 'Something in your bag is no longer available. Refresh and try again.')
    }

    // Stock is checked here as well as at fulfilment: better to refuse before
    // taking money than to refund afterwards. Untracked or backorderable
    // variants always pass.
    if (variant.trackInventory && !variant.allowBackorder && variant.stock < quantity) {
      const left = variant.stock
      return fail(
        409,
        left === 0
          ? `${product.name} (${variantTitle(variant.optionValues)}) just sold out.`
          : `Only ${left} left of ${product.name} (${variantTitle(variant.optionValues)}).`,
      )
    }

    // Stripe cannot fetch images from localhost, so only send them from a real
    // origin — the checkout page just shows no thumbnail in development.
    const image = product.media[0]?.url
    const images =
      image && origin.startsWith('https://') ? [`${origin}${image}`] : undefined

    lineItems.push({
      quantity,
      price_data: {
        currency: CURRENCY,
        unit_amount: toMinorUnits(variant.price),
        // The sticker price covers the shirt and its shipping. Wherever Stripe
        // Tax has an active registration, the state's tax is added on top of
        // this amount at checkout; everywhere else nothing is added. (Was
        // 'inclusive' until 2026-11-06, see PRD, Payments.)
        tax_behavior: 'exclusive',
        product_data: {
          name: product.name,
          description: variantTitle(variant.optionValues) || undefined,
          images,
          // The webhook reads this back to know exactly which variant to
          // decrement. Carried per line, so it scales past metadata's size cap.
          metadata: { variant_id: variant.id, product_name: product.name },
        },
      },
    })
  }

  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/cart`,
    // Carries the visitor's analytics session id through to the webhook, so a
    // purchase event can be linked back to the funnel that led to it.
    metadata: parsed.data.analyticsSessionId ? { analytics_session_id: parsed.data.analyticsSessionId } : undefined,
    // Lets a customer type their welcome code (SCRIPTS-XXXX) on Stripe's page.
    // The code itself is made at signup; Stripe enforces single use and expiry.
    allow_promotion_codes: true,
    // No accounts in SCR!PTS, so Stripe collects the email itself.
    shipping_address_collection: { allowed_countries: SHIP_TO },
    phone_number_collection: { enabled: true },
    // Tracks nexus thresholds per state from day one and, once a state has an
    // active registration in the Stripe Tax dashboard, collects tax there
    // (on top of the price above) without any code change.
    // Needs Stripe Tax turned on for this account at dashboard.stripe.com/tax.
    automatic_tax: { enabled: true },
    // Flat pricing: shipping is part of the item price.
    // Deliberately NO shipping_options: a zero-cost rate is rendered by
    // Stripe as "Free" beside its label, which contradicts "included". With
    // no rate, Checkout shows no shipping row, and the webhook already
    // treats a missing shipping_cost as zero.
  })

  if (!session.url) return fail(502, 'Stripe did not return a checkout URL.')
  return ok({ url: session.url })
}
