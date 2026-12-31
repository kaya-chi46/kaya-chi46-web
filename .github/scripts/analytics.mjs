import { appendFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

// Both Hosting targets deploy the same SSR function.
const legacy = parseEnv(process.env.LEGACY_ENV || '')
const id = (
  process.env.GA_ID ||
  legacy.NUXT_PUBLIC_GA_ID ||
  legacy.GTM_ID ||
  ''
).trim()

if (/^G-[A-Z0-9]+$/.test(id)) {
  appendFileSync(process.env.GITHUB_ENV, `NUXT_PUBLIC_GA_ID=${id}\n`)
} else {
  console.warn(
    '::warning::Set the NUXT_PUBLIC_GA_ID repository variable to a GA4 measurement ID (G-...).',
  )
}
