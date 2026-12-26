import type { Metadata } from 'next'

import type { AdminOrder } from '@/lib/admin/types'
import EmailTabs, { type EmailTab } from '@/components/admin/EmailTabs'
import { getAllCopy } from '@/lib/server/emailCopy.repo'
import { TEMPLATES, type EmailTemplateId } from '@/lib/server/emails/defaults'
import { orderConfirmationEmail } from '@/lib/server/emails/orderConfirmation'
import { orderShippedEmail } from '@/lib/server/emails/orderShipped'
import { orderDeliveredEmail } from '@/lib/server/emails/orderDelivered'
import { welcomeEmail } from '@/lib/server/emails/welcome'
import { orderMoney } from '@/lib/admin/mockOrders'
import { LAUNCH_PRICE } from '@/lib/products'

export const metadata: Metadata = {
  title: 'Emails — SCR!PTS',
  robots: { index: false, follow: false },
}

// Always render the copy as it is right now, never a cached version.
export const dynamic = 'force-dynamic'

/**
 * Sample order used for the previews — deliberately awkward: two line items,
 * different sizes, a quantity above one and a multi-line address, so the
 * fiddly cases show up here rather than in a customer's inbox.
 */
const SAMPLE: AdminOrder = {
  id: 'SCR-1042',
  customer: {
    name: 'Maya Okafor',
    email: 'maya@example.com',
    phone: '+1 415 555 0123',
    address: ['22 Rivington Street', 'London, EC2A 3DY, UK'],
  },
  ...orderMoney([
    { productName: '"ANXIETY" — White', size: 'M', qty: 2, unitPrice: LAUNCH_PRICE },
    { productName: '"LOVE" — Army Green', size: 'L', qty: 1, unitPrice: LAUNCH_PRICE },
  ]),
  date: '2026-09-06',
  status: 'paid',
  paymentStatus: 'paid',
  timeline: { makingAt: null, placedAt: '2026-09-06T10:00:00Z', shippedAt: null, deliveredAt: null },
}

const ORDER_BUILDERS = {
  order_confirmation: orderConfirmationEmail,
  order_shipped: orderShippedEmail,
  order_delivered: orderDeliveredEmail,
} as const

/** The welcome preview shows a sample code that expires two weeks out, like a real one. */
const SAMPLE_EXPIRES = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)

export default async function EmailsPage() {
  const stored = await getAllCopy()

  const tabs: EmailTab[] = TEMPLATES.map((spec) => {
    const id = spec.id as EmailTemplateId
    const mail =
      id === 'welcome'
        ? welcomeEmail('fan@example.com', 'SCRIPTS-K7M2', SAMPLE_EXPIRES, 'sample-token', stored[id])
        : ORDER_BUILDERS[id](SAMPLE, stored[id])
    return {
      spec,
      initial: stored[id] ?? {},
      preview: { subject: mail.subject, html: mail.html, text: mail.text },
    }
  })

  return (
    <div className="pb-16">
      <h1 className="text-[28px] uppercase tracking-[0.04em] mb-2" style={{ fontFamily: 'var(--font-bebas)' }}>
        Emails
      </h1>
      <p className="text-[13px] text-grey mb-8 max-w-[68ch]">
        The emails SCR!PTS sends. Rewrite any of them here — no code, no deploy. The preview
        beside each one uses a sample order or sample code; the grey text in an empty field is what will send if
        you leave it blank.
      </p>

      <EmailTabs tabs={tabs} />
    </div>
  )
}
