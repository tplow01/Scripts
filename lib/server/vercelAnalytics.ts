import 'server-only'

import type { Row, TrafficReport } from '@/lib/admin/trafficSample'

/**
 * Reads site traffic from Vercel Web Analytics for the back office's Traffic page.
 *
 * Vercel's query API (https://vercel.com/docs/analytics/web-analytics-api) takes
 * an access token and returns pageviews and visitors, grouped by whatever
 * dimension we ask for. Three env vars switch it on; without them the page
 * keeps showing clearly-labelled sample numbers and nothing here runs:
 *
 *   VERCEL_API_TOKEN              an access token (vercel.com/account/tokens)
 *   VERCEL_ANALYTICS_PROJECT_ID   this project's id or name
 *   VERCEL_TEAM_ID                only if the project belongs to a team
 *
 * Server-only: the token must never reach the browser.
 */

const BASE = 'https://api.vercel.com/v1/query/web-analytics/visits/aggregate'
const CACHE_MS = 60_000

export function isVercelAnalyticsConfigured(): boolean {
  return Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_ANALYTICS_PROJECT_ID)
}

export class VercelAnalyticsError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
  }
}

/** What each aggregate row looks like: the keys we ask for, plus the two metrics. */
interface ApiRow {
  timestamp?: string
  pageviews?: number
  visitors?: number
  [dimension: string]: unknown
}

type Fetch = typeof fetch

const isoDay = (d: Date) => d.toISOString().slice(0, 10)

function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setUTCDate(out.getUTCDate() + n)
  return out
}

async function query(
  fetchImpl: Fetch,
  params: Record<string, string>,
): Promise<ApiRow[]> {
  const url = new URL(BASE)
  url.searchParams.set('projectId', process.env.VERCEL_ANALYTICS_PROJECT_ID as string)
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set('teamId', process.env.VERCEL_TEAM_ID)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}` },
    cache: 'no-store',
  })
  if (!res.ok) {
    // Never echo Vercel's body back to the browser: log it, throw something plain.
    console.error('[vercel-analytics] request failed:', res.status, await res.text().catch(() => ''))
    throw new VercelAnalyticsError(
      res.status === 401 || res.status === 403
        ? 'Vercel rejected the access token.'
        : res.status === 404
          ? 'Web Analytics is not switched on for this Vercel project yet (Vercel → project → Analytics → Enable).'
          : 'Vercel Analytics did not answer.',
      res.status,
    )
  }
  const json = (await res.json()) as { data?: ApiRow[] }
  return Array.isArray(json.data) ? json.data : []
}

const sum = (rows: ApiRow[], key: 'pageviews' | 'visitors') =>
  rows.reduce((n, r) => n + (typeof r[key] === 'number' ? (r[key] as number) : 0), 0)

function regionName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}

const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Turn one grouped query into ranked rows, biggest first. */
function ranked(
  rows: ApiRow[],
  dimension: string,
  metric: 'pageviews' | 'visitors',
  label: (raw: string) => string,
): Row[] {
  return rows
    .map((r) => ({
      label: label(typeof r[dimension] === 'string' ? (r[dimension] as string) : ''),
      value: typeof r[metric] === 'number' ? (r[metric] as number) : 0,
    }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
}

/**
 * Pure: shape the raw API rows into the report the page draws. Kept separate
 * from the fetching so it can be tested without a network.
 */
export function buildReport(input: {
  days: number
  today: Date
  daily: ApiRow[]
  total: ApiRow[]
  prevTotal: ApiRow[] | null
  pages: ApiRow[]
  referrers: ApiRow[]
  countries: ApiRow[]
  devices: ApiRow[]
  browsers: ApiRow[]
}): TrafficReport {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

  // Days with no traffic are simply absent from the response; fill them with
  // zeros so the chart's x axis is always a full, evenly spaced range.
  const byDay = new Map(
    input.daily.map((r) => [String(r.timestamp ?? '').slice(0, 10), r] as const),
  )
  const days = Array.from({ length: input.days }, (_, i) => {
    const d = addDays(input.today, i - (input.days - 1))
    const row = byDay.get(isoDay(d))
    return {
      label: fmt.format(d),
      visitors: typeof row?.visitors === 'number' ? row.visitors : 0,
      views: typeof row?.pageviews === 'number' ? row.pageviews : 0,
    }
  })

  return {
    days,
    // Visitors across the whole range, de-duplicated by Vercel. Summing the daily
    // rows would count a returning visitor once per day.
    visitors: sum(input.total, 'visitors'),
    views: sum(input.total, 'pageviews'),
    prev: input.prevTotal
      ? { visitors: sum(input.prevTotal, 'visitors'), views: sum(input.prevTotal, 'pageviews') }
      : null,
    pages: ranked(input.pages, 'requestPath', 'pageviews', (p) => p || '/'),
    referrers: ranked(input.referrers, 'referrerHostname', 'visitors', (h) => h || 'Direct'),
    countries: ranked(input.countries, 'country', 'visitors', (c) => (c.length === 2 ? regionName(c) : c || 'Unknown')),
    devices: ranked(input.devices, 'deviceType', 'visitors', (d) => capitalise(d) || 'Unknown'),
    browsers: ranked(input.browsers, 'browserName', 'visitors', (b) => b || 'Unknown'),
  }
}

const cache = new Map<number, { at: number; report: TrafficReport }>()

/** Fetch one report. Cached for a minute so a few clicks on the range switch don't hammer Vercel. */
export async function fetchTraffic(
  days: number,
  opts: { fetchImpl?: Fetch; now?: Date } = {},
): Promise<TrafficReport> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const today = opts.now ?? new Date()

  const hit = cache.get(days)
  if (!opts.fetchImpl && hit && Date.now() - hit.at < CACHE_MS) return hit.report

  const since = isoDay(addDays(today, -(days - 1)))
  const until = isoDay(today)
  const prevSince = isoDay(addDays(today, -(2 * days - 1)))
  const prevUntil = isoDay(addDays(today, -days))
  const range = { since, until }

  const [daily, total, pages, referrers, countries, devices, browsers, prevTotal] = await Promise.all([
    query(fetchImpl, { ...range, by: 'day' }),
    // One dimension is required, so group by `environment`: a single production row of whole-range totals.
    query(fetchImpl, { ...range, by: 'environment' }),
    query(fetchImpl, { ...range, by: 'requestPath', limit: '7' }),
    query(fetchImpl, { ...range, by: 'referrerHostname', limit: '6' }),
    query(fetchImpl, { ...range, by: 'country', limit: '7' }),
    query(fetchImpl, { ...range, by: 'deviceType', limit: '5' }),
    query(fetchImpl, { ...range, by: 'browserName', limit: '5' }),
    // The comparison period can fall outside the plan's reporting window (30 days back on Hobby): skip the change chips rather than fail the page.
    query(fetchImpl, { since: prevSince, until: prevUntil, by: 'environment' }).catch(() => null),
  ])

  const report = buildReport({ days, today, daily, total, prevTotal, pages, referrers, countries, devices, browsers })
  if (!opts.fetchImpl) cache.set(days, { at: Date.now(), report })
  return report
}
