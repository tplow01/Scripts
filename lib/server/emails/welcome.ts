import type { OutgoingEmail } from '@/lib/server/email'
import { siteUrl } from '@/lib/server/siteUrl'

import { fill, mergeCopy, type Copy } from './defaults'
import { escapeHtml, unsubscribeFooter } from './layout'

const INK = '#0D0D0D'
const GREY = '#6F6F73'
const PINK = '#FF8AC7'
const PINK_DEEP = '#FF4FA3'
const PAPER = '#F7F7F5'

const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }

/** Sent once, the moment a signup claims its welcome code. */
export function welcomeEmail(
  email: string,
  code: string,
  expiresAt: Date,
  unsubscribeToken: string,
  stored?: Copy | null,
): OutgoingEmail {
  const COPY = mergeCopy('welcome', stored)
  const expires = expiresAt.toLocaleDateString('en-US', DATE_FORMAT)
  const codeTerms = fill(COPY.codeTerms, { expires })
  const listItems = COPY.listItems.split('\n').map((l) => l.trim()).filter(Boolean)
  const unsubscribeUrl = `${siteUrl()}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
  const footer = unsubscribeFooter(unsubscribeUrl)

  const base = siteUrl()
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:${INK};">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:${INK};">
      <tr>
        <td align="center" style="padding:24px 12px 40px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;font-family:Helvetica,Arial,sans-serif;">
            <tr>
              <td align="center" style="padding:0 0 20px;">
                <img src="${base}/assets/wordmark.png" width="150" alt="SCR!PTS" style="display:block;width:150px;height:auto;border:0;">
              </td>
            </tr>
            <tr>
              <td style="border:3px solid ${PINK};line-height:0;">
                <img src="${base}/email/welcome-hero.gif" width="514" alt="Item obtained: 10% off your first order" style="display:block;width:100%;height:auto;border:0;">
              </td>
            </tr>
            <tr>
              <td style="background:${PAPER};border:3px solid ${PINK};border-top:0;padding:32px 28px 28px;text-align:center;">
                <div style="text-align:center;font-size:30px;line-height:1.1;font-weight:bold;letter-spacing:0.02em;text-transform:uppercase;color:${INK};padding-bottom:16px;">
                  ${escapeHtml(COPY.headline)}
                </div>
                <p style="margin:0 0 14px;text-align:center;font-size:15px;line-height:1.65;color:${INK};">
                  ${escapeHtml(COPY.body)}
                </p>
                <p style="margin:0 0 24px;text-align:center;font-size:15px;line-height:1.65;font-weight:bold;color:${INK};">
                  ${escapeHtml(COPY.offer)}
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 28px;">
                  <tr>
                    <td style="background:${PINK};border:3px solid ${INK};padding:22px 16px;text-align:center;box-shadow:5px 5px 0 ${INK};">
                      <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:${INK};padding-bottom:10px;">
                        &#9733; Your code &#9733;
                      </div>
                      <div style="background:${PAPER};border:3px solid ${INK};padding:12px 8px;font-family:'Courier New',monospace;font-weight:bold;font-size:24px;letter-spacing:0.08em;color:${INK};">
                        ${escapeHtml(code)}
                      </div>
                      <div style="margin:12px 0 18px;font-size:12px;color:${INK};">${escapeHtml(codeTerms)}</div>
                      <a href="${base}/inventory"
                         style="display:inline-block;background:${INK};color:${PINK};text-decoration:none;padding:14px 30px;font-size:13px;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;border:3px solid ${INK};">
                        ${escapeHtml(COPY.ctaLabel)}
                      </a>
                    </td>
                  </tr>
                </table>
                <div style="text-align:center;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${GREY};padding-bottom:8px;">
                  ${escapeHtml(COPY.listHeading)}
                </div>
                <div style="text-align:center;font-size:14px;line-height:2;color:${INK};padding-bottom:24px;">
                  ${listItems.map((l) => escapeHtml(l)).join('<br>')}
                </div>
                <div style="text-align:center;font-size:14px;font-weight:bold;color:${PINK_DEEP};">
                  ${escapeHtml(COPY.signoff)}
                </div>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 8px 0;font-size:11px;line-height:1.7;color:${GREY};">
                A home for creative culture.<br>
                <span style="color:${PINK};">scripts.studio</span>
                ${footer.html.replace(`color:${GREY}`, `color:${GREY};text-align:center`)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    COPY.headline, '', COPY.body, '', COPY.offer, '',
    code, codeTerms, `${COPY.ctaLabel}: ${siteUrl()}/inventory`, '',
    COPY.listHeading, ...listItems.map((l) => `- ${l}`), '',
    COPY.signoff, '', footer.text,
  ].join('\n')

  return {
    to: email,
    subject: COPY.subject,
    html,
    text,
    headers: {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }
}
