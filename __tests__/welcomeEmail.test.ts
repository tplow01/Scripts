import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { welcomeEmail } from '@/lib/server/emails/welcome'

describe('welcomeEmail', () => {
  const expiresAt = new Date('2026-10-04T00:00:00Z')
  const make = (stored?: Record<string, string> | null) =>
    welcomeEmail('fan@example.com', 'SCRIPTS-K7M2', expiresAt, 'tok_abc', stored)

  it('is addressed to the signup and names the code in subject, html and text', () => {
    const mail = make()
    expect(mail.to).toBe('fan@example.com')
    expect(mail.subject).toContain('10%')
    expect(mail.html).toContain('SCRIPTS-K7M2')
    expect(mail.text).toContain('SCRIPTS-K7M2')
  })

  it('leaves no placeholder unfilled', () => {
    const mail = make()
    expect(mail.html).not.toMatch(/\{\w+\}/)
    expect(mail.text).not.toMatch(/\{\w+\}/)
  })

  it('escapes an overridden field so it cannot inject markup', () => {
    const mail = make({ headline: '<img src=x onerror=alert(1)>' })
    expect(mail.html).not.toContain('<img src=x onerror=alert(1)>')
    expect(mail.html).toContain('&lt;img')
  })

  it('carries an unsubscribe link with the token, and List-Unsubscribe headers', () => {
    const mail = make()
    expect(mail.html).toContain('tok_abc')
    expect(mail.text).toContain('tok_abc')
    expect(mail.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    expect(mail.headers?.['List-Unsubscribe']).toContain('tok_abc')
  })

  it('falls back to default copy when nothing is overridden', () => {
    expect(make(null).html).toContain("You&#39;re in.")
  })
})
