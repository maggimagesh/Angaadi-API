/*
 * Change-detection test site: /cdtest/** on angaadi.dev.
 * angaadi.dev (Angaadi-UI) forwards /cdtest and /cdtest/* here with an
 * external rewrite, so the public URL stays https://angaadi.dev/cdtest/<page>.
 * All logic lives in src/cdtest; see docs/cdtest/README.md.
 */
import type { NextApiRequest, NextApiResponse } from 'next'
import { handle } from '@/cdtest/app.js'

export const config = {
  api: {
    bodyParser: { sizeLimit: '10kb' },
    responseLimit: false,
  },
  // The `slow` page waits 90 s before answering.
  maxDuration: 120,
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await handle(req, res)
}
