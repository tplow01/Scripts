import { fail, notConfigured, ok } from '@/lib/server/http'
import {
  addSignup,
  claimWelcomeCode,
  markWelcomeSent,
  releaseWelcomeCode,
} from '@/lib/server/newsletter.repo'
import { clientIp } from '@/lib/server/clientIp'
import { checkRateLimit } from '@/lib/server/rateLimit'
import { isDatabaseConfigured } from '@/lib/server/supabase'
import { newsletterSchema } from '@/lib/schemas/product'
import { randomWelcomeCode } from '@/lib/server/promoCode'
import { createWelcomePromoCode, isStripeConfigured } from '@/lib/server/stripe'
import { welcomeEmail } from '@/lib/server/emails/welcome'
import { getCopy } from '@/lib/server/emailCopy.repo'
import { isEmailConfigured, sendEmail } from '@/lib/server/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CODE_LIFETIME_MS = 14 * 24 * 60 * 60 * 1000

/**
 * POST: join the list and, when Stripe is configured, get a one-time 10% code
 * by email.
 *
 * The answer is always `{ subscribed: true }` once the address is valid: a
 * Stripe or Resend failure must never make a visitor think signing up didn't
 * work. With no STRIPE_SECRET_KEY the welcome step is skipped and signup saves
 * the address as it always did; adding the key switches the emails on.
 */
export async function POST(req: Request) {
  if (!isDatabaseConfigured()) return notConfigured()

  // A person signs up once. Five tries a minute per IP is generous for typos
  // and still stops a script filling the subscriber table (or Stripe's list
  // of promotion codes).
  if (!checkRateLimit(`newsletter:${clientIp(req)}`, { limit: 5, windowMs: 60_000 })) {
    return fail(429, 'Too many tries. Give it a minute.')
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'Expected a JSON body.')
  }

  const parsed = newsletterSchema.safeParse(body)
  if (!parsed.success) {
    return fail(422, 'Enter a valid email address.', parsed.error.flatten())
  }

  const email = parsed.data.email.toLowerCase().trim()
  await addSignup(email, parsed.data.source)

  // Needs both: a code with no way to deliver it would only litter Stripe.
  if (isStripeConfigured() && isEmailConfigured()) await sendWelcome(email)

  return ok({ subscribed: true }, 201)
}

async function sendWelcome(email: string): Promise<void> {
  let code: string | null = null
  try {
    const candidate = randomWelcomeCode()
    const expiresAt = new Date(Date.now() + CODE_LIFETIME_MS)
    const claimed = await claimWelcomeCode(email, candidate, expiresAt)
    if (!claimed) return // already welcomed (or unknown row): never a second code
    code = candidate

    await createWelcomePromoCode(candidate, expiresAt)
    const copy = await getCopy('welcome')
    const result = await sendEmail(welcomeEmail(email, candidate, expiresAt, claimed.unsubscribeToken, copy))
    if (!result.sent) throw new Error(result.reason ?? 'email not sent')
    await markWelcomeSent(email)
  } catch (err) {
    // The signup itself is saved. Hand the code back so their next attempt can
    // retry, and log it so a human can see it happened.
    console.error('[newsletter] welcome flow failed:', err)
    if (code) {
      await releaseWelcomeCode(email, code).catch((e) =>
        console.error('[newsletter] could not release welcome code:', e),
      )
    }
  }
}
