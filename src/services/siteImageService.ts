import prisma from '@/lib/prisma'
import { siteImageUrl } from '@/lib/siteImages'

export class SiteImageService {
  async list(set?: string) {
    const rows = await prisma.site_images.findMany({
      where: set ? { set } : undefined,
      orderBy: [{ set: 'asc' }, { name: 'asc' }],
    })
    return rows.map(({ path, id: _id, ...row }) => ({ ...row, url: siteImageUrl(path) }))
  }

  /** Where the file is, or null when there is no such picture. */
  async locate(set: string, name: string): Promise<string | null> {
    const row = await prisma.site_images.findUnique({ where: { set_name: { set, name } }, select: { path: true } })
    return row ? siteImageUrl(row.path) : null
  }
}
