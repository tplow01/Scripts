'use client'

import { AlertTriangle, Eye, Layers, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import Card from '@/components/admin/Card'
import { LineChart } from '@/components/admin/charts'
import type { MetricRange } from '@/components/admin/MetricShell'
import StatCard from '@/components/admin/StatCard'
import { sampleTraffic, type Row, type TrafficReport } from '@/lib/admin/trafficSample'

const RANGES: MetricRange[] = [7, 14, 30]

type Source =
  | { kind: 'loading' }
  | { kind: 'sample' }
  | { kind: 'live'; report: TrafficReport }
  | { kind: 'error'; message: string }

function delta(now: number, before: number | undefined): { pct: number; dir: 'up' | 'down' | 'flat' } | undefined {
  if (before === undefined) return undefined
  if (!before) return { pct: 0, dir: 'flat' }
  const pct = Math.round(((now - before) / before) * 100)
  return { pct: Math.abs(pct), dir: pct === 0 ? 'flat' : pct > 0 ? 'up' : 'down' }
}

/** A ranked list with a proportional bar behind each row, like the Funnel page. */
function RankList({ rows, total, empty = 'Nothing yet.' }: { rows: Row[]; total: number; empty?: string }) {
  if (rows.length === 0) return <p className="text-[12px] text-grey">{empty}</p>
  const top = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="divide-y divide-grey/15">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-3 py-2.5 text-[13px]">
          <div className="relative min-w-0 flex-1 h-7 flex items-center">
            <div className="absolute inset-y-0 left-0 rounded-sm bg-pink/15" style={{ width: `${(r.value / top) * 100}%` }} />
            <span className="relative truncate pl-2 text-paper/90">{r.label}</span>
          </div>
          <span className="w-14 shrink-0 text-right tabular-nums text-paper/80">{r.value.toLocaleString()}</span>
          <span className="w-10 shrink-0 text-right tabular-nums text-grey">{total ? Math.round((r.value / total) * 100) : 0}%</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Site traffic, from Vercel Web Analytics.
 *
 * Shows sample numbers until a Vercel token is connected, and says so. The
 * Funnel page covers what visitors DO inside the game and shop; this covers who
 * arrives, from where, on what.
 */
export default function TrafficPage() {
  const [range, setRange] = useState<MetricRange>(14)
  const [source, setSource] = useState<Source>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    setSource({ kind: 'loading' })
    void (async () => {
      try {
        const res = await fetch(`/api/admin/traffic?days=${range}`)
        const body = await res.json().catch(() => null)
        if (cancelled) return
        if (!res.ok) {
          setSource({ kind: 'error', message: body?.error?.message ?? 'Could not load traffic.' })
        } else if (body?.configured) {
          setSource({ kind: 'live', report: body.report as TrafficReport })
        } else {
          setSource({ kind: 'sample' })
        }
      } catch {
        if (!cancelled) setSource({ kind: 'error', message: 'Could not reach the server.' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [range])

  const sample = useMemo(() => sampleTraffic(range), [range])
  const report = source.kind === 'live' ? source.report : source.kind === 'sample' ? sample : null

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[32px] sm:text-[40px] leading-none uppercase tracking-[0.04em]" style={{ fontFamily: 'var(--font-bebas)' }}>
          Traffic
        </h1>
        <div className="flex shrink-0 rounded-lg border border-grey/30 overflow-hidden" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={`px-3 sm:px-4 py-2 text-[11px] sm:text-[12px] font-semibold transition-colors ${
                range === r ? 'bg-pink text-ink' : 'text-grey hover:text-paper'
              }`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {source.kind === 'sample' && (
        <div role="status" className="mt-6 flex items-start gap-3 border border-[#E8B93C]/40 bg-[#E8B93C]/10 px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#E8B93C]" />
          <p className="text-[13px] leading-relaxed text-paper">
            <span className="font-bold uppercase tracking-[0.08em] text-[#E8B93C]">Sample data</span>
            {' — '}
            these numbers are made up. Add the Vercel token (<code className="text-pink">VERCEL_API_TOKEN</code> and{' '}
            <code className="text-pink">VERCEL_ANALYTICS_PROJECT_ID</code>) to see your real traffic.
          </p>
        </div>
      )}

      {source.kind === 'error' && (
        <div role="alert" className="mt-6 flex items-start gap-3 border border-[#E05252]/40 bg-[#E05252]/10 px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#E05252]" />
          <p className="text-[13px] leading-relaxed text-paper">
            <span className="font-bold uppercase tracking-[0.08em] text-[#E05252]">Couldn&apos;t load traffic</span>
            {' — '}
            {source.message}
          </p>
        </div>
      )}

      {source.kind === 'loading' && <p className="mt-6 text-[12px] text-grey">Loading…</p>}

      {report && <TrafficBody report={report} range={range} />}

      {source.kind === 'live' && (
        <p className="mt-6 text-[11px] text-grey">Live from Vercel Analytics. Updates about once a minute.</p>
      )}
    </div>
  )
}

function TrafficBody({ report, range }: { report: TrafficReport; range: MetricRange }) {
  const step = Math.max(1, Math.floor(report.days.length / 5))
  const ticks = report.days.filter((_, i) => i % step === 0).map((d) => d.label)
  const perVisit = report.visitors ? report.views / report.visitors : 0
  const prevPerVisit = report.prev && report.prev.visitors ? report.prev.views / report.prev.visitors : undefined

  return (
    <>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Visitors" value={report.visitors.toLocaleString()} icon={<Users size={20} />} delta={delta(report.visitors, report.prev?.visitors)} />
        <StatCard label="Page views" value={report.views.toLocaleString()} icon={<Eye size={20} />} delta={delta(report.views, report.prev?.views)} />
        <StatCard label="Pages per visitor" value={perVisit.toFixed(1)} icon={<Layers size={20} />} delta={delta(Math.round(perVisit * 10), prevPerVisit === undefined ? undefined : Math.round(prevPerVisit * 10))} />
      </div>

      <Card className="mt-4" title={`Visitors & page views · last ${range} days`}>
        <LineChart
          height={150}
          ticks={ticks}
          labels={report.days.map((d) => d.label)}
          series={[
            { color: '#FF8AC7', label: 'Visitors', points: report.days.map((d) => d.visitors) },
            { color: '#6F6F73', label: 'Page views', points: report.days.map((d) => d.views) },
          ]}
        />
      </Card>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Top pages"><RankList rows={report.pages} total={report.views} empty="No page views in this range." /></Card>
        <Card title="Where they come from"><RankList rows={report.referrers} total={report.visitors} empty="No visitors in this range." /></Card>
        <Card title="Countries"><RankList rows={report.countries} total={report.visitors} empty="No visitors in this range." /></Card>
        <div className="grid grid-cols-1 gap-4 content-start">
          <Card title="Devices"><RankList rows={report.devices} total={report.visitors} empty="No visitors in this range." /></Card>
          <Card title="Browsers"><RankList rows={report.browsers} total={report.visitors} empty="No visitors in this range." /></Card>
        </div>
      </div>
    </>
  )
}
