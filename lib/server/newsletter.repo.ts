import 'server-only'

import { isDatabaseConfigured, serverClient } from './supabase'

/**
 * Newsletter signups. Storing `consented_at` is the point: an email address
 * with no record of when it was given is a liability, not an asset.
 */
export async function addSignup(email: string, source = 'footer'): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error('Supabase is not configured; refusing to drop a signup on the floor.')
  }

  // Signing up twice is not an error worth showing a visitor. Signing up again
  // after unsubscribing puts them back on the list, but never issues a second
  // welcome code: that stays keyed off welcome_code being null.
  const { error } = await serverClient()
    .from('newsletter_signups')
    .upsert(
      { email: email.toLowerCase().trim(), source, unsubscribed_at: null },
      { onConflict: 'email' },
    )
  if (error) throw new Error(`addSignup: ${error.message}`)
}

export interface ClaimedCode {
  unsubscribeToken: string
}

/**
 * Reserve `code` for `email`, but only if that email has never had one.
 *
 * This is the whole safety mechanism against double-sends: two concurrent
 * signups (a double click, a retried request) race to `update ... where
 * welcome_code is null`, and only one of them can win that row. The loser's
 * update touches zero rows and gets `null` back: no code, no email.
 */
export async function claimWelcomeCode(
  email: string,
  code: string,
  expiresAt: Date,
): Promise<ClaimedCode | null> {
  if (!isDatabaseConfigured()) return null

  const { data, error } = await serverClient()
    .from('newsletter_signups')
    .update({ welcome_code: code, welcome_code_expires_at: expiresAt.toISOString() })
    .eq('email', email.toLowerCase().trim())
    .is('welcome_code', null)
    .select('unsubscribe_token')
    .maybeSingle()

  if (error) throw new Error(`claimWelcomeCode: ${error.message}`)
  return data ? { unsubscribeToken: (data as { unsubscribe_token: string }).unsubscribe_token } : null
}

/**
 * Give a claimed code back when the email never went out (Stripe or Resend
 * failed), so the person's next signup attempt can try again instead of being
 * stuck with a code they were never sent. Only touches rows whose welcome
 * email has not been sent.
 */
export async function releaseWelcomeCode(email: string, code: string): Promise<void> {
  if (!isDatabaseConfigured()) return
  const { error } = await serverClient()
    .from('newsletter_signups')
    .update({ welcome_code: null, welcome_code_expires_at: null })
    .eq('email', email.toLowerCase().trim())
    .eq('welcome_code', code)
    .is('welcome_sent_at', null)
  if (error) throw new Error(`releaseWelcomeCode: ${error.message}`)
}

export async function markWelcomeSent(email: string): Promise<void> {
  if (!isDatabaseConfigured()) return
  const { error } = await serverClient()
    .from('newsletter_signups')
    .update({ welcome_sent_at: new Date().toISOString() })
    .eq('email', email.toLowerCase().trim())
  if (error) throw new Error(`markWelcomeSent: ${error.message}`)
}

/** Returns true if a matching, not-already-unsubscribed row was updated. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return false
  const { data, error } = await serverClient()
    .from('newsletter_signups')
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq('unsubscribe_token', token)
    .is('unsubscribed_at', null)
    .select('email')
    .maybeSingle()
  if (error) throw new Error(`unsubscribeByToken: ${error.message}`)
  return Boolean(data)
}
