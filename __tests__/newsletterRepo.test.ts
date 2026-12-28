import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const maybeSingle = vi.fn()
const finalEq = vi.fn()
const updateArgs = vi.fn()
const isArgs = vi.fn()

vi.mock('@/lib/server/supabase', () => ({
  isDatabaseConfigured: () => true,
  serverClient: () => ({
    from: () => ({
      update: (v: unknown) => {
        updateArgs(v)
        const q: Record<string, unknown> = {}
        q.eq = (...a: unknown[]) => { finalEq(...a); return q }
        q.is = (...a: unknown[]) => { isArgs(...a); return q }
        q.select = () => q
        q.maybeSingle = maybeSingle
        // `await q` for chains with no terminal call
        q.then = (res: (v: unknown) => void) => res({ error: null })
        return q
      },
    }),
  }),
}))

import { claimWelcomeCode, releaseWelcomeCode, unsubscribeByToken } from '@/lib/server/newsletter.repo'

describe('newsletter repo', () => {
  it('claim returns the unsubscribe token when a row was updated', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { unsubscribe_token: 'tok_x' }, error: null })
    expect(await claimWelcomeCode('A@b.com', 'SCRIPTS-AAAA', new Date())).toEqual({ unsubscribeToken: 'tok_x' })
    expect(isArgs).toHaveBeenCalledWith('welcome_code', null)
    expect(finalEq).toHaveBeenCalledWith('email', 'a@b.com')
  })

  it('claim returns null when the row already has a code', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null })
    expect(await claimWelcomeCode('a@b.com', 'SCRIPTS-AAAA', new Date())).toBeNull()
  })

  it('release only clears a code whose email was never sent', async () => {
    isArgs.mockClear()
    await releaseWelcomeCode('a@b.com', 'SCRIPTS-AAAA')
    expect(updateArgs).toHaveBeenLastCalledWith({ welcome_code: null, welcome_code_expires_at: null })
    expect(finalEq).toHaveBeenCalledWith('welcome_code', 'SCRIPTS-AAAA')
    expect(isArgs).toHaveBeenCalledWith('welcome_sent_at', null)
  })

  it('unsubscribe reports whether a row changed', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { email: 'a@b.com' }, error: null })
    expect(await unsubscribeByToken('tok')).toBe(true)
    maybeSingle.mockResolvedValueOnce({ data: null, error: null })
    expect(await unsubscribeByToken('tok')).toBe(false)
  })
})
