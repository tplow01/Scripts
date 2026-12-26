import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { buildReport, fetchTraffic, isVercelAnalyticsConfigured } from '@/lib/server/vercelAnalytics'

const TODAY = new Date('2026-12-26T12:00:00Z')

beforeEach(() => {
  vi.stubEnv('VERCEL_API_TOKEN', 'tok_secret')
  vi.stubEnv('VERCEL_ANALYTICS_PROJECT_ID', 'prj_123')
  vi.stubEnv('VERCEL_TEAM_ID', 'team_9')
})
afterEach(() => vi.unstubAllEnvs())

describe('isVercelAnalyticsConfigured', () => {
  it('needs both the token and the project id', () => {
    expect(isVercelAnalyticsConfigured()).toBe(true)
    vi.stubEnv('VERCEL_API_TOKEN', '')
    expect(isVercelAnalyticsConfigured()).toBe(false)
  })
})

describe('buildReport', () => {
  const base = { days: 3, today: TODAY, daily: [], total: [], prevTotal: null, pages: [], referrers: [], countries: [], devices: [], browsers: [] }

  it('fills days with no traffic with zeros, oldest first', () => {
    const r = buildReport({ ...base, daily: [{ timestamp: '2026-12-25T00:00:00.000Z', pageviews: 9, visitors: 4 }] })
    expect(r.days.map((d) => d.label)).toEqual(['Dec 24', 'Dec 25', 'Dec 26'])
    expect(r.days.map((d) => d.visitors)).toEqual([0, 4, 0])
    expect(r.days.map((d) => d.views)).toEqual([0, 9, 0])
  })

  it('takes totals from the whole-range row, not by summing days', () => {
    const r = buildReport({
      ...base,
      daily: [{ timestamp: '2026-12-25T00:00:00.000Z', pageviews: 9, visitors: 4 }, { timestamp: '2026-12-26T00:00:00.000Z', pageviews: 9, visitors: 4 }],
      total: [{ environment: 'production', pageviews: 18, visitors: 5 }],
    })
    expect(r.visitors).toBe(5)
    expect(r.views).toBe(18)
  })

  it('has no previous period when that query was unavailable', () => {
    expect(buildReport(base).prev).toBeNull()
    expect(buildReport({ ...base, prevTotal: [{ pageviews: 4, visitors: 2 }] }).prev).toEqual({ visitors: 2, views: 4 })
  })

  it('labels and ranks the breakdowns', () => {
    const r = buildReport({
      ...base,
      pages: [{ requestPath: '/inventory', pageviews: 5 }, { requestPath: '/', pageviews: 9 }],
      referrers: [{ referrerHostname: '', visitors: 7 }, { referrerHostname: 'instagram.com', visitors: 3 }],
      countries: [{ country: 'US', visitors: 6 }],
      devices: [{ deviceType: 'mobile', visitors: 8 }],
      browsers: [{ browserName: 'Safari', visitors: 2 }, { browserName: 'Chrome', visitors: 0 }],
    })
    expect(r.pages.map((p) => p.label)).toEqual(['/', '/inventory'])
    expect(r.referrers[0]).toEqual({ label: 'Direct', value: 7 })
    expect(r.countries[0].label).toBe('United States')
    expect(r.devices[0].label).toBe('Mobile')
    expect(r.browsers).toEqual([{ label: 'Safari', value: 2 }])
  })
})

describe('fetchTraffic', () => {
  const okJson = (data: unknown[]) => new Response(JSON.stringify({ version: 1, data }), { status: 200 })

  it('sends the token as a bearer header and the project, team and range as query params', async () => {
    const calls: { url: URL; init?: RequestInit }[] = []
    const fetchImpl = vi.fn(async (url: URL | string, init?: RequestInit) => {
      calls.push({ url: new URL(String(url)), init })
      return okJson([])
    }) as unknown as typeof fetch

    await fetchTraffic(7, { fetchImpl, now: TODAY })

    expect(calls).toHaveLength(8)
    const daily = calls.find((c) => c.url.searchParams.get('by') === 'day')!
    expect((daily.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok_secret')
    expect(daily.url.searchParams.get('projectId')).toBe('prj_123')
    expect(daily.url.searchParams.get('teamId')).toBe('team_9')
    expect(daily.url.searchParams.get('since')).toBe('2026-12-20')
    expect(daily.url.searchParams.get('until')).toBe('2026-12-26')
    // The comparison period is the 7 days before that.
    const prev = calls.filter((c) => c.url.searchParams.get('by') === 'environment' && c.url.searchParams.get('since') === '2026-12-13')
    expect(prev).toHaveLength(1)
    expect(prev[0].url.searchParams.get('until')).toBe('2026-12-19')
  })

  it('omits teamId for a personal project', async () => {
    vi.stubEnv('VERCEL_TEAM_ID', '')
    const seen: URL[] = []
    const fetchImpl = (async (url: URL | string) => (seen.push(new URL(String(url))), okJson([]))) as unknown as typeof fetch
    await fetchTraffic(7, { fetchImpl, now: TODAY })
    expect(seen.every((u) => !u.searchParams.has('teamId'))).toBe(true)
  })

  it('still returns a report when only the comparison period fails', async () => {
    const fetchImpl = (async (url: URL | string) => {
      return new URL(String(url)).searchParams.get('since') === '2026-12-13' ? new Response('nope', { status: 400 }) : okJson([])
    }) as unknown as typeof fetch
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const r = await fetchTraffic(7, { fetchImpl, now: TODAY })
    expect(r.prev).toBeNull()
  })

  it('throws a plain message, never Vercel\'s body, when the token is rejected', async () => {
    const fetchImpl = (async () => new Response('token tok_secret is invalid', { status: 403 })) as unknown as typeof fetch
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(fetchTraffic(7, { fetchImpl, now: TODAY })).rejects.toThrow('Vercel rejected the access token.')
  })

  it('explains a 404 as Web Analytics not being enabled', async () => {
    const fetchImpl = (async () => new Response('{"error":{"code":"not_found"}}', { status: 404 })) as unknown as typeof fetch
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(fetchTraffic(7, { fetchImpl, now: TODAY })).rejects.toThrow('not switched on')
  })
})
