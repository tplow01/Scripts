/**
 * Placeholder traffic numbers for the back office's Traffic page.
 *
 * Shaped like what Vercel Web Analytics reports (visitors, page views, top pages /
 * referrers / countries / devices) so the page can be built
 * and judged before a Vercel token exists. Deterministic: same range, same
 * numbers, so screenshots and reloads agree. Replace with the real query once
 * the token is set; the page only depends on the `TrafficReport` shape.
 */

export interface Row {
  label: string
  value: number
}

export interface TrafficReport {
  days: { label: string; visitors: number; views: number }[]
  visitors: number
  views: number
  /** The period just before this one, for the change chips. Null when unavailable. */
  prev: { visitors: number; views: number } | null
  pages: Row[]
  referrers: Row[]
  countries: Row[]
  devices: Row[]
  browsers: Row[]
}

/** Small seeded PRNG (mulberry32) so the sample never flickers between renders. */
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SHARE = <T extends [string, number]>(rows: T[], total: number): Row[] => {
  const sum = rows.reduce((n, [, w]) => n + w, 0)
  return rows.map(([label, w]) => ({ label, value: Math.round((w / sum) * total) }))
}

export function sampleTraffic(range: number): TrafficReport {
  const rand = rng(range * 7919)
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
  const end = new Date('2026-12-26T12:00:00Z')

  const days = Array.from({ length: range }, (_, i) => {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - (range - 1 - i))
    const weekend = [0, 6].includes(d.getUTCDay())
    const trend = 1 + (i / range) * 0.35
    const visitors = Math.round((90 + rand() * 60) * trend * (weekend ? 1.25 : 1))
    const views = Math.round(visitors * (2.1 + rand() * 0.9))
    return { label: fmt.format(d), visitors, views }
  })

  const visitors = days.reduce((n, d) => n + d.visitors, 0)
  const views = days.reduce((n, d) => n + d.views, 0)

  return {
    days,
    visitors,
    views,
    prev: {
      visitors: Math.round(visitors * 0.88),
      views: Math.round(views * 0.93),
    },
    pages: SHARE(
      [['/', 46], ['/inventory', 22], ['/basement', 11], ['/products/anxiety-white', 8], ['/products/love-army-green', 6], ['/cart', 4], ['/checkout/success', 3]],
      views,
    ),
    referrers: SHARE(
      [['Direct', 38], ['instagram.com', 27], ['tiktok.com', 16], ['google.com', 8], ['t.co', 6], ['discord.com', 5]],
      visitors,
    ),
    countries: SHARE(
      [['United States', 52], ['United Kingdom', 21], ['Canada', 7], ['Australia', 6], ['Germany', 5], ['France', 4], ['Other', 5]],
      visitors,
    ),
    devices: SHARE([['Mobile', 71], ['Desktop', 26], ['Tablet', 3]], visitors),
    browsers: SHARE([['Safari', 54], ['Chrome', 36], ['Firefox', 4], ['Edge', 3], ['Other', 3]], visitors),
  }
}
