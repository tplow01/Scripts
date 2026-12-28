import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const addSignup = vi.fn()
const claimWelcomeCode = vi.fn()
const markWelcomeSent = vi.fn()
const releaseWelcomeCode = vi.fn()
const createWelcomePromoCode = vi.fn()
const sendEmail = vi.fn()
let stripeOn = true
let emailOn = true

vi.mock('@/lib/server/supabase', () => ({ isDatabaseConfigured: () => true }))
vi.mock('@/lib/server/newsletter.repo', () => ({
  addSignup, claimWelcomeCode, markWelcomeSent, releaseWelcomeCode,
}))
vi.mock('@/lib/server/stripe', () => ({
  createWelcomePromoCode, isStripeConfigured: () => stripeOn,
}))
vi.mock('@/lib/server/email', () => ({ sendEmail, isEmailConfigured: () => emailOn }))
vi.mock('@/lib/server/emailCopy.repo', () => ({ getCopy: async () => ({}) }))

function req(body: unknown, ip = '9.9.9.9') {
  return new Request('http://localhost/api/newsletter', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': ip },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  stripeOn = true
  emailOn = true
  addSignup.mockReset().mockResolvedValue(undefined)
  claimWelcomeCode.mockReset().mockResolvedValue({ unsubscribeToken: 'tok_1' })
  markWelcomeSent.mockReset().mockResolvedValue(undefined)
  releaseWelcomeCode.mockReset().mockResolvedValue(undefined)
  createWelcomePromoCode.mockReset().mockResolvedValue(undefined)
  sendEmail.mockReset().mockResolvedValue({ sent: true })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('POST /api/newsletter', () => {
  it('subscribes, claims a code, creates it in Stripe, and emails it', async () => {
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'Fan@Example.com' }, '1.1.1.1'))
    expect(res.status).toBe(201)
    expect(addSignup).toHaveBeenCalledWith('fan@example.com', undefined)
    expect(claimWelcomeCode).toHaveBeenCalled()
    expect(createWelcomePromoCode).toHaveBeenCalled()
    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(sendEmail.mock.calls[0][0].to).toBe('fan@example.com')
    expect(markWelcomeSent).toHaveBeenCalledWith('fan@example.com')
    expect(releaseWelcomeCode).not.toHaveBeenCalled()
  })

  it('without a Stripe key it only saves the signup', async () => {
    stripeOn = false
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'fan@example.com' }, '2.2.2.2'))
    expect(res.status).toBe(201)
    expect(addSignup).toHaveBeenCalled()
    expect(claimWelcomeCode).not.toHaveBeenCalled()
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it('without a Resend key it makes no code', async () => {
    emailOn = false
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'fan@example.com' }, '3.3.3.3'))
    expect(res.status).toBe(201)
    expect(claimWelcomeCode).not.toHaveBeenCalled()
    expect(createWelcomePromoCode).not.toHaveBeenCalled()
  })

  it('sends no second email when the signup already has a code', async () => {
    claimWelcomeCode.mockResolvedValue(null)
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'fan@example.com' }, '4.4.4.4'))
    expect(res.status).toBe(201)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(createWelcomePromoCode).not.toHaveBeenCalled()
  })

  it('still answers 201 when Stripe fails, and releases the code for a retry', async () => {
    createWelcomePromoCode.mockRejectedValue(new Error('stripe down'))
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'fan@example.com' }, '5.5.5.5'))
    expect(res.status).toBe(201)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(markWelcomeSent).not.toHaveBeenCalled()
    expect(releaseWelcomeCode).toHaveBeenCalledWith('fan@example.com', expect.stringMatching(/^SCRIPTS-/))
  })

  it('releases the code when the email is not delivered', async () => {
    sendEmail.mockResolvedValue({ sent: false, reason: 'domain not verified' })
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'fan@example.com' }, '6.6.6.6'))
    expect(res.status).toBe(201)
    expect(markWelcomeSent).not.toHaveBeenCalled()
    expect(releaseWelcomeCode).toHaveBeenCalled()
  })

  it('rejects an invalid address', async () => {
    const { POST } = await import('@/app/api/newsletter/route')
    const res = await POST(req({ email: 'nope' }, '7.7.7.7'))
    expect(res.status).toBe(422)
    expect(addSignup).not.toHaveBeenCalled()
  })

  it('rejects the 6th request from the same IP within a minute', async () => {
    const { POST } = await import('@/app/api/newsletter/route')
    for (let i = 0; i < 5; i++) {
      expect((await POST(req({ email: `f${i}@example.com` }, '8.8.8.8'))).status).toBe(201)
    }
    expect((await POST(req({ email: 'f5@example.com' }, '8.8.8.8'))).status).toBe(429)
  })
})
