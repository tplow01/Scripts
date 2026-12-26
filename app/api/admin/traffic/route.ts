import { requireAdmin } from '@/lib/server/auth'
import { fail, ok } from '@/lib/server/http'
import { fetchTraffic, isVercelAnalyticsConfigured, VercelAnalyticsError } from '@/lib/server/vercelAnalytics'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_DAYS = [7, 14, 30] as const

export async function GET(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  // Not connected yet: say so plainly and let the page keep showing sample data.
  if (!isVercelAnalyticsConfigured()) return ok({ configured: false })

  const raw = Number(new URL(req.url).searchParams.get('days'))
  const days = (VALID_DAYS as readonly number[]).includes(raw) ? raw : 14

  try {
    return ok({ configured: true, report: await fetchTraffic(days) })
  } catch (err) {
    const message =
      err instanceof VercelAnalyticsError ? err.message : 'Could not load traffic from Vercel.'
    return fail(502, message)
  }
}
