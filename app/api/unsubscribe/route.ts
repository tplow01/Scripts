import { z } from 'zod'

import { fail, notConfigured, ok } from '@/lib/server/http'
import { isDatabaseConfigured } from '@/lib/server/supabase'
import { unsubscribeByToken } from '@/lib/server/newsletter.repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({ token: z.string().min(1).max(200) })

/**
 * POST, not GET: this must never fire just because a mail client or a link
 * scanner prefetched the URL out of the email.
 */
export async function POST(req: Request) {
  if (!isDatabaseConfigured()) return notConfigured()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'Expected a JSON body.')
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return fail(422, 'Missing or invalid token.')

  const unsubscribed = await unsubscribeByToken(parsed.data.token)
  if (!unsubscribed) return fail(404, 'We could not find that subscription.')
  return ok({ unsubscribed: true })
}
