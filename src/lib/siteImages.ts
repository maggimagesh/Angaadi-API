/** Names and addresses for the pictures in the `site-images` storage bucket. */

export const SITE_IMAGES_BUCKET = 'site-images'

/** A set or picture name: lower-case words joined by hyphens. */
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const isImageName = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 80 && NAME.test(value)

/** "phone-a.webp" and "phone-a" are the same picture. */
export const stripExtension = (value: string): string => value.replace(/\.(webp|png|jpe?g|avif)$/, '')

export function siteImageUrl(path: string, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): string {
  if (!supabaseUrl) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set')
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${SITE_IMAGES_BUCKET}/${path}`
}

type Choice = string | [string, string]

/* What a product is called says more than its category, so names go first. */
const BY_NAME: [RegExp, Choice][] = [
  [/\b(tab|tablet|ipad|pad)\b/, 'tablet'],
  [/controller|gamepad|joystick|console|playstation|xbox|nintendo/, 'gamepad'],
  [/headset|headphone|over-ear|on-ear|\bwh-/, ['headphones-a', 'headphones-b']],
  [/speaker|soundbar|echo dot/, 'speaker'],
  [/airdopes|buds|earbud|earphone|true wireless|airpod|neckband/, ['buds-a', 'buds-b']],
  [/mixer|grinder|juicer|blender/, 'mixer'],
  [/fryer|oven|microwave/, 'fryer'],
  [/cooktop|induction|stove/, 'cooktop'],
  [/vacuum/, 'vacuum'],
  [/kettle/, 'kettle'],
  [/purifier/, 'purifier'],
  [/\biron\b/, 'iron'],
  [/\bfan\b|cooler/, 'fan'],
  [/helmet/, 'helmet'],
  [/sofa|chair|couch|recliner/, 'sofa'],
  [/macbook|laptop|notebook|thinkpad|chromebook/, ['laptop-a', 'laptop-b']],
  [/\bwatch\b|colorfit|fitbit/, ['watch-a', 'watch-b']],
  [/\btv\b|television/, ['tv-a', 'tv-b']],
]

const BY_CATEGORY: Record<string, Choice> = {
  'mobiles-tablets': ['phone-a', 'phone-b'],
  'laptops-computers': ['laptop-a', 'laptop-b'],
  'tvs-appliances': ['tv-a', 'tv-b'],
  'audio-headphones': ['headphones-a', 'buds-a'],
  'fashion-lifestyle': 'shirt',
  'home-kitchen': ['kettle', 'fryer'],
  'beauty-personal-care': 'bottle',
  'books-media': 'book',
  'sports-fitness': 'helmet',
  'grocery-gourmet': 'pouch',
  smartwatches: ['watch-a', 'watch-b'],
  gaming: 'gamepad',
  'baby-care': 'bottle',
  'pet-supplies': 'pouch',
  automotive: 'helmet',
  furniture: 'sofa',
}

/* On these shelves a word in the title ("iron", "pad") is never the gadget. */
const CATEGORY_ONLY = new Set([
  'fashion-lifestyle',
  'beauty-personal-care',
  'books-media',
  'grocery-gourmet',
  'baby-care',
  'furniture',
  'pet-supplies',
])

/** The `daybreak` picture for a product. The same slug always gets the same one. */
export function productImageName(product: { slug: string; productname: string; categorySlug: string }): string {
  const text = product.productname.toLowerCase()
  const named = CATEGORY_ONLY.has(product.categorySlug)
    ? undefined
    : BY_NAME.find(([words]) => words.test(text))?.[1]
  const choice = named ?? BY_CATEGORY[product.categorySlug] ?? 'pouch'
  if (typeof choice === 'string') return choice
  let hash = 0
  for (const c of product.slug) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  return choice[hash % 2]
}

/** The picture that stands for a whole category. */
export function categoryImageName(slug: string): string {
  const choice = BY_CATEGORY[slug] ?? 'pouch'
  return typeof choice === 'string' ? choice : choice[0]
}
