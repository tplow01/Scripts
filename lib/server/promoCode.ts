import 'server-only'
import { randomBytes } from 'node:crypto'

/**
 * No 0/O/1/I — the code goes into an email and gets typed at checkout, so a
 * character that looks like another is a support ticket.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function randomWelcomeCode(): string {
  const bytes = randomBytes(4)
  let suffix = ''
  for (const byte of bytes) suffix += ALPHABET[byte % ALPHABET.length]
  return `SCRIPTS-${suffix}`
}
