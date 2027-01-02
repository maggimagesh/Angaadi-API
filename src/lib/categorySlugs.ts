/** Slugs the categories had before they matched the storefront's. Old callers still work. */
const FORMER: Record<string, string> = {
  'mobiles-and-tablets': 'mobiles-tablets',
  'laptops-and-computers': 'laptops-computers',
  'tv-and-appliances': 'tvs-appliances',
  'audioand-headphones': 'audio-headphones',
  'fashion-and-lifestyle': 'fashion-lifestyle',
  'home-and-kitchen': 'home-kitchen',
  'beauty-and-personalcare': 'beauty-personal-care',
  'books-and-media': 'books-media',
  'sports-and-fitness': 'sports-fitness',
  'grocery-and-gourmet': 'grocery-gourmet',
}

export const currentCategorySlug = (slug: string): string =>
  Object.prototype.hasOwnProperty.call(FORMER, slug) ? FORMER[slug] : slug

/** The ids the storefront uses in its addresses (/products?categoryId=3). */
export const CATEGORY_IDS: Record<string, number> = {
  'mobiles-tablets': 1,
  'laptops-computers': 2,
  'tvs-appliances': 3,
  'audio-headphones': 4,
  'fashion-lifestyle': 5,
  'home-kitchen': 6,
  'beauty-personal-care': 7,
  'books-media': 8,
  'sports-fitness': 9,
  'grocery-gourmet': 10,
  smartwatches: 11,
  gaming: 21,
  'baby-care': 22,
  'pet-supplies': 23,
  automotive: 24,
  furniture: 25,
}
