'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const CONTACT = 'info.scriptsstudio@gmail.com'

function UnsubscribeForm() {
  const token = useSearchParams().get('token')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')

  async function confirm() {
    if (!token) return
    setState('busy')
    try {
      const res = await fetch('/api/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      setState(res.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  if (!token) {
    return (
      <p className="text-[14px]">
        That unsubscribe link is missing its token. Email {CONTACT} and we&apos;ll take you off the list by hand.
      </p>
    )
  }

  if (state === 'done') {
    return (
      <>
        <p className="text-[14px] mb-4">You&apos;re off the list. No more emails from us.</p>
        <Link href="/inventory" className="underline text-[13px] font-bold uppercase tracking-[0.06em]">
          Back to the shop
        </Link>
      </>
    )
  }

  if (state === 'error') {
    return (
      <p className="text-[14px]">
        That didn&apos;t go through. You may already be off the list. If emails keep coming, write to {CONTACT}.
      </p>
    )
  }

  return (
    <>
      <p className="text-[14px] mb-6">Take you off the SCR!PTS mailing list?</p>
      <button
        onClick={confirm}
        disabled={state === 'busy'}
        className="bg-[#0d0d0d] text-white text-[12px] font-bold uppercase tracking-[0.1em] px-6 py-3 disabled:opacity-50"
      >
        {state === 'busy' ? 'Working…' : 'Unsubscribe'}
      </button>
    </>
  )
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen bg-white text-[#0d0d0d] flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-[28px] uppercase tracking-[0.04em] mb-6" style={{ fontFamily: 'var(--font-bebas)' }}>
        Unsubscribe
      </h1>
      <Suspense fallback={null}>
        <UnsubscribeForm />
      </Suspense>
    </div>
  )
}
