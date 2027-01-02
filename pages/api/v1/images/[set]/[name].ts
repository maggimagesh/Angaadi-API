import type { NextApiRequest, NextApiResponse } from 'next'
import { SiteImageService } from '@/services/siteImageService'
import { isImageName, stripExtension } from '@/lib/siteImages'
import { withCORS } from '@/middleware/cors'

/**
 * GET /api/v1/images/daybreak/phone-a: use it as an <img src>. Redirects to
 * the file in storage, so the picture's bytes never pass through the API.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { set } = req.query
  const name = typeof req.query.name === 'string' ? stripExtension(req.query.name) : undefined
  if (!isImageName(set) || !isImageName(name)) {
    return res.status(400).json({ error: 'Invalid image name' })
  }

  try {
    const url = await new SiteImageService().locate(set, name)
    if (!url) return res.status(404).json({ error: 'Image not found' })
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800')
    return res.redirect(302, url)
  } catch (error) {
    console.error('Finding a site image failed:', error)
    return res.status(500).json({ error: 'Could not find that image' })
  }
}

export default withCORS(handler)
