import type { NextApiRequest, NextApiResponse } from 'next'
import { SiteImageService } from '@/services/siteImageService'
import { isImageName } from '@/lib/siteImages'
import { withCORS } from '@/middleware/cors'

/** GET /api/v1/images, or ?set=daybreak for one set. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { set } = req.query
  if (set !== undefined && !isImageName(set)) {
    return res.status(400).json({ error: 'Invalid image set' })
  }

  try {
    const images = await new SiteImageService().list(set)
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).json({ images })
  } catch (error) {
    console.error('Listing site images failed:', error)
    return res.status(500).json({ error: 'Could not list images' })
  }
}

export default withCORS(handler)
