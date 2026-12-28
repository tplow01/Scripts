import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { randomWelcomeCode } from '@/lib/server/promoCode'

describe('randomWelcomeCode', () => {
  it('matches SCRIPTS-XXXX using only unambiguous characters', () => {
    for (let i = 0; i < 200; i++) {
      expect(randomWelcomeCode()).toMatch(/^SCRIPTS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/)
    }
  })

  it('is not obviously deterministic', () => {
    const codes = new Set(Array.from({ length: 50 }, () => randomWelcomeCode()))
    expect(codes.size).toBeGreaterThan(40)
  })
})
