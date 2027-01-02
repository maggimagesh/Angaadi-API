// Catalogue seed data: 16 categories with 12-14 products each (200+ total).
// Pure data + builder so tests can validate it without a database; the
// actual upserts live in prisma/seedCatalog.ts.
//
// imageurl is intentionally empty here: prisma/seedCatalog.ts points each
// product at its picture in our own storage (src/lib/siteImages.ts).

export interface CatalogCategorySeed {
  categoryname: string
  description: string
  slug: string
  badge: string
  displayorder: number
  icon: string
  isactive: boolean
}

export interface CatalogProductSeed {
  categorySlug: string
  productname: string
  brand: string
  description: string
  badge: string
  price: number
  oldprice: number
  discountpercent: number
  starrating: number
  ratingscount: number
  stock: number
  freedelivery: boolean
  slug: string
  imageurl: string
  isactive: boolean
  keyfeatures: string[]
  productdetails: string
}

// [name, brand, price (INR), target discount %, star rating, ratings count,
//  key features separated by "|"]
type ProductSpec = [string, string, number, number, number, number, string]

interface CategorySpec {
  categoryname: string
  slug: string
  description: string
  badge: string
  icon: string
  detailsSuffix: string
  products: ProductSpec[]
}

const BADGES = [
  'Bestseller',
  'Trending',
  'Value Pick',
  'Top Rated',
  'New Launch',
  'Deal of the Day',
  'Premium',
  'Limited Stock',
]

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
}

/** MRP derived from the target discount, rounded up to a ...99 shelf price. */
function deriveOldPrice(price: number, targetDiscountPercent: number): number {
  const raw = price / (1 - targetDiscountPercent / 100)
  const step = raw >= 1000 ? 100 : 10
  return Math.max(price + 1, Math.ceil(raw / step) * step - 1)
}

function discountPercent(price: number, oldprice: number): number {
  if (oldprice <= price) return 0
  return Math.round(((oldprice - price) / oldprice) * 100)
}

const CATEGORY_SPECS: CategorySpec[] = [
  {
    categoryname: 'Mobiles & Tablets',
    slug: 'mobiles-tablets',
    description: 'Smartphones, tablets and accessories from top Indian and global brands',
    badge: 'Up to 40% off',
    icon: '📱',
    detailsSuffix: 'Price inclusive of all taxes. 1-year brand warranty on the device.',
    products: [
      ['Samsung Galaxy M35 5G (8GB RAM, 128GB, Moonlight Blue)', 'Samsung', 16999, 32, 4.3, 48210, '6000mAh battery|120Hz Super AMOLED display|50MP OIS camera'],
      ['Redmi Note 14 5G (8GB RAM, 256GB, Titan Black)', 'Redmi', 18999, 24, 4.2, 36540, '108MP AI camera|45W turbo charging|IP64 splash resistant'],
      ['Apple iPhone 15 (128GB, Blue)', 'Apple', 65900, 18, 4.6, 52180, 'A16 Bionic chip|48MP main camera|Dynamic Island'],
      ['OnePlus Nord CE4 Lite 5G (8GB RAM, 128GB)', 'OnePlus', 17999, 28, 4.4, 29870, '5500mAh battery|80W SUPERVOOC charging|120Hz AMOLED'],
      ['realme Narzo 70 Pro 5G (8GB RAM, 128GB)', 'realme', 15999, 36, 4.2, 21450, 'Sony IMX890 OIS camera|67W fast charge|Air Gestures'],
      ['Vivo T3x 5G (6GB RAM, 128GB, Crimson Bliss)', 'Vivo', 13499, 30, 4.1, 18930, '6000mAh battery|Snapdragon 6 Gen 1|44W FlashCharge'],
      ['Motorola Moto G85 5G (8GB RAM, 128GB)', 'Motorola', 16999, 26, 4.3, 15760, 'pOLED curved display|50MP OIS camera|IP52 water repellent'],
      ['POCO X6 Pro 5G (8GB RAM, 256GB)', 'POCO', 22999, 34, 4.4, 24310, 'Dimensity 8300-Ultra|120Hz CrystalRes AMOLED|67W turbo charging'],
      ['iQOO Z9 5G (8GB RAM, 128GB, Brushed Green)', 'iQOO', 18999, 24, 4.4, 17620, 'Dimensity 7200|120Hz AMOLED|44W FlashCharge'],
      ['Apple iPad 10th Gen Wi-Fi (64GB, Silver)', 'Apple', 34900, 13, 4.7, 31240, '10.9-inch Liquid Retina|A14 Bionic|Touch ID'],
      ['Samsung Galaxy Tab A9+ Wi-Fi (8GB RAM, 128GB)', 'Samsung', 20999, 30, 4.4, 9870, '11-inch 90Hz display|Quad speakers|7040mAh battery'],
      ['Lenovo Tab M11 Wi-Fi (4GB RAM, 128GB) with Pen', 'Lenovo', 14999, 25, 4.2, 6540, '11-inch 90Hz display|Pen included|Quad speakers with Dolby Atmos'],
      ['Nokia 105 4G Feature Phone (Dual SIM)', 'Nokia', 2599, 26, 4.0, 43210, '4G VoLTE calling|Wireless FM radio|Long standby battery'],
    ],
  },
  {
    categoryname: 'Laptops & Computers',
    slug: 'laptops-computers',
    description: 'Laptops, desktops and computer accessories for work, study and play',
    badge: 'Student deals',
    icon: '💻',
    detailsSuffix: 'Price inclusive of all taxes. 1-year onsite brand warranty.',
    products: [
      ['HP Laptop 15s, Intel Core i5 12th Gen, 16GB RAM, 512GB SSD', 'HP', 52990, 24, 4.3, 12480, '15.6-inch FHD anti-glare|Backlit keyboard|Fast charge 50% in 45 min'],
      ['Lenovo IdeaPad Slim 3, Ryzen 5 5500U, 16GB RAM, 512GB SSD', 'Lenovo', 42990, 28, 4.2, 15670, '15.6-inch FHD|Rapid Charge Boost|Dolby Audio speakers'],
      ['Apple MacBook Air M2 (8GB RAM, 256GB SSD, Midnight)', 'Apple', 84900, 15, 4.8, 28940, 'Apple M2 chip|13.6-inch Liquid Retina|Up to 18 hrs battery'],
      ['Dell Inspiron 3530, Intel Core i3 13th Gen, 8GB RAM, 512GB SSD', 'Dell', 38990, 22, 4.1, 8930, '15.6-inch 120Hz FHD|ExpressCharge|Windows 11 + MS Office'],
      ['ASUS Vivobook 15, Intel Core i5 13th Gen, 16GB RAM, 512GB SSD', 'ASUS', 54990, 26, 4.4, 7640, '15.6-inch FHD|180-degree hinge|Backlit keyboard'],
      ['Acer Aspire Lite, Ryzen 5 5625U, 16GB RAM, 512GB SSD', 'Acer', 39990, 33, 4.2, 11230, '15.6-inch FHD IPS|Metal body|Wi-Fi 6'],
      ['MSI Thin 15 Gaming Laptop, Intel i5, RTX 2050, 16GB RAM', 'MSI', 52990, 27, 4.3, 5410, '144Hz gaming display|NVIDIA RTX 2050|Cooler Boost 5'],
      ['Logitech M331 Silent Plus Wireless Mouse', 'Logitech', 1295, 35, 4.5, 68420, 'Silent clicks|24-month battery|USB nano receiver'],
      ['HP 150 Wireless Keyboard and Mouse Combo', 'HP', 1599, 38, 4.2, 32150, '2.4GHz wireless|Spill-resistant keys|12-month battery'],
      ['SanDisk Extreme Portable SSD 1TB, 1050MB/s', 'SanDisk', 7499, 42, 4.6, 21340, '1050MB/s read speed|IP65 dust and water resistance|USB-C'],
      ['WD Blue SN580 NVMe SSD 500GB PCIe Gen4', 'Western Digital', 4299, 31, 4.6, 9870, '4150MB/s read|PCIe Gen4|5-year warranty'],
      ['ZEBRONICS Zeb-Transformer Gaming Keyboard and Mouse', 'ZEBRONICS', 1199, 52, 4.1, 45670, 'RGB LED backlight|Aluminium body|Braided cable'],
      ['Portronics 6-in-1 USB-C Hub with HDMI 4K', 'Portronics', 1499, 50, 4.3, 18760, '4K HDMI output|100W PD charging|3 USB 3.0 ports'],
    ],
  },
  {
    categoryname: 'TVs & Appliances',
    slug: 'tvs-appliances',
    description: 'Smart TVs, refrigerators, washing machines and home appliances',
    badge: 'Exchange offers',
    icon: '📺',
    detailsSuffix: 'Free installation where applicable. Price inclusive of all taxes.',
    products: [
      ['Mi 43-inch 4K Ultra HD Smart Google TV', 'Mi', 26999, 40, 4.4, 42310, '4K Dolby Vision|30W Dolby Audio|Google TV with voice remote'],
      ['Samsung 55-inch Crystal 4K Smart TV', 'Samsung', 43990, 39, 4.5, 18760, 'Crystal Processor 4K|HDR10+|Object Tracking Sound Lite'],
      ['LG 1.5 Ton 5 Star Dual Inverter Split AC', 'LG', 42990, 38, 4.4, 23450, 'AI Dual Inverter|4-in-1 convertible cooling|Copper condenser'],
      ['Daikin 1 Ton 3 Star Inverter Split AC', 'Daikin', 33990, 32, 4.3, 15670, 'PM 2.5 filter|Coanda airflow|Econo mode'],
      ['Whirlpool 265L 3 Star Frost Free Double Door Refrigerator', 'Whirlpool', 28990, 31, 4.2, 12340, 'IntelliSense inverter|FreshFlow air tower|Convertible freezer'],
      ['LG 7 Kg 5 Star Front Load Washing Machine', 'LG', 32990, 29, 4.5, 9870, 'Steam wash|Smart Inverter motor|6 Motion DD'],
      ['Samsung 7 Kg Fully Automatic Top Load Washing Machine', 'Samsung', 16490, 34, 4.3, 21340, 'Ecobubble technology|Digital Inverter|Magic filter'],
      ['IFB 23L Convection Microwave Oven', 'IFB', 12990, 28, 4.3, 8760, '101 auto cook menus|Steam clean|Keep warm function'],
      ['Philips Air Fryer XL 6.2L with Rapid Air', 'Philips', 9995, 41, 4.5, 34560, '90% less fat|7 preset menus|Touch panel'],
      ['Crompton Energion 1200mm BLDC Ceiling Fan', 'Crompton', 3299, 45, 4.2, 28760, 'BLDC motor saves 65% power|Remote control|5-star rated'],
      ['Havells 25L Storage Water Heater (Geyser)', 'Havells', 10499, 37, 4.4, 11230, 'Glass-coated tank|8-bar pressure|Shock-safe plug'],
      ['Kent Grand Plus RO Water Purifier 9L', 'Kent', 16999, 32, 4.2, 19870, 'RO + UV + UF + TDS control|9L storage|Wall mountable'],
      ['Voltas 1.5 Ton 3 Star Window AC', 'Voltas', 28490, 30, 4.1, 7650, 'High ambient cooling|Copper condenser|Sleep mode'],
    ],
  },
  {
    categoryname: 'Audio & Headphones',
    slug: 'audio-headphones',
    description: 'Earbuds, headphones, speakers and soundbars for every budget',
    badge: 'Up to 60% off',
    icon: '🎧',
    detailsSuffix: 'Price inclusive of all taxes. 1-year brand warranty.',
    products: [
      ['boAt Airdopes 141 True Wireless Earbuds', 'boAt', 1299, 57, 4.1, 128540, '42 hours total playtime|ENx clear calls|IPX4 sweat resistant'],
      ['Sony WH-1000XM5 Wireless Noise Cancelling Headphones', 'Sony', 26990, 23, 4.7, 15430, 'Industry-leading ANC|30-hour battery|Hi-Res Audio'],
      ['Noise Buds VS104 Pro with 45dB ANC', 'Noise', 1799, 55, 4.2, 45670, '45dB hybrid ANC|45-hour playtime|Quad mic ENC'],
      ['JBL Flip 6 Portable Bluetooth Speaker', 'JBL', 9499, 27, 4.6, 21340, 'IP67 waterproof|12 hours playtime|Bold JBL bass'],
      ['boAt Stone 350 Bluetooth Speaker 10W', 'boAt', 1499, 50, 4.2, 67890, '10W RMS sound|IPX7 waterproof|12-hour playback'],
      ['Realme Buds Air 5 Pro with 50dB ANC', 'realme', 3999, 33, 4.4, 18760, '50dB ANC|40-hour battery|Dual device connection'],
      ['ZEBRONICS Zeb-Juke Bar 3902 Soundbar 80W', 'ZEBRONICS', 3999, 47, 4.1, 12340, '80W output|Bluetooth + HDMI ARC|Wall mountable'],
      ['Sony SRS-XB100 Portable Speaker', 'Sony', 4990, 29, 4.5, 9870, 'IP67 waterproof|16-hour battery|Sound diffusion processor'],
      ['Apple AirPods Pro (2nd Generation) with MagSafe Case', 'Apple', 22900, 12, 4.7, 34560, '2x active noise cancelling|Adaptive transparency|USB-C charging'],
      ['Sennheiser HD 350BT Wireless Headphones', 'Sennheiser', 5990, 40, 4.4, 8760, '30-hour battery|Bluetooth 5.0|Voice assistant support'],
      ['Mivi DuoPods A350 Earbuds with 50 Hours Playtime', 'Mivi', 999, 60, 4.0, 76540, '50-hour playtime|13mm drivers|Made in India'],
      ['JBL Tune 510BT Wireless On-Ear Headphones', 'JBL', 2999, 40, 4.3, 28760, '40-hour battery|Pure Bass sound|Multipoint connection'],
      ['Portronics SoundDrum P Bluetooth Speaker 20W', 'Portronics', 1799, 55, 4.2, 15430, '20W output|IPX6 splash proof|TWS pairing'],
    ],
  },
  {
    categoryname: 'Home & Kitchen',
    slug: 'home-kitchen',
    description: 'Cookware, kitchen appliances and home essentials for Indian homes',
    badge: 'Festive picks',
    icon: '🍳',
    detailsSuffix: 'Price inclusive of all taxes. Easy returns within 7 days.',
    products: [
      ['Prestige Svachh 5L Aluminium Pressure Cooker', 'Prestige', 1895, 30, 4.4, 45670, 'Deep lid controls spillage|Gas + induction compatible|5-year warranty'],
      ['Pigeon Favourite 3L Outer Lid Pressure Cooker', 'Pigeon', 1099, 45, 4.2, 67890, 'ISI certified|Food-grade aluminium|Ergonomic handles'],
      ['Milton Thermosteel Flip Lid Flask 1L', 'Milton', 1145, 36, 4.5, 34560, '24 hours hot or cold|304 stainless steel|Leak-proof flip lid'],
      ['Cello Opalware Dinner Set 33 Pieces', 'Cello', 2499, 50, 4.3, 12340, 'Break and chip resistant|Microwave safe|33-piece family set'],
      ['Butterfly Jet Elite Mixer Grinder 750W, 4 Jars', 'Butterfly', 3799, 42, 4.3, 23450, '750W heavy-duty motor|4 stainless jars|5-year motor warranty'],
      ['Bajaj Rex 500W Mixer Grinder, 3 Jars', 'Bajaj', 2499, 38, 4.2, 28760, '500W motor|3 jars with lids|2-year warranty'],
      ['Wonderchef Granite Non-Stick Cookware Set 5 Pieces', 'Wonderchef', 3499, 46, 4.4, 9870, 'Granite non-stick coating|Induction friendly|Soft-touch handles'],
      ['Agaro Elite Electric Kettle 1.8L Stainless Steel', 'Agaro', 999, 50, 4.3, 18760, '1500W rapid boil|Auto shut-off|Cordless design'],
      ['Borosil Hydra 750ml Stainless Steel Bottle', 'Borosil', 645, 35, 4.4, 15430, 'Vacuum insulated|Keeps cold 24 hours|Leak-proof cap'],
      ['Home Puff Cotton Double Bedsheet with 2 Pillow Covers', 'Home Puff', 699, 65, 4.1, 45670, 'Glace cotton|King size 90x100 inch|Fade-resistant print'],
      ['Wakefit Memory Foam Pillow, Set of 2', 'Wakefit', 1199, 40, 4.3, 32150, 'Memory foam support|Breathable cover|3-year warranty'],
      ['Solimo Microfibre Bath Towel 600 GSM, Set of 2', 'Solimo', 549, 45, 4.2, 21340, '600 GSM absorbent|Quick dry|Lint-free'],
      ['KENT Electric Rice Cooker 2.8L with Steamer', 'Kent', 3299, 34, 4.2, 7650, '2.8L capacity|Keep-warm mode|Non-stick inner pot'],
    ],
  },
  {
    categoryname: 'Smartwatches',
    slug: 'smartwatches',
    description: 'Smartwatches and fitness bands with calling, AMOLED and health tracking',
    badge: 'New launches',
    icon: '⌚',
    detailsSuffix: 'Price inclusive of all taxes. 1-year brand warranty.',
    products: [
      ['Noise ColorFit Pro 5 Smartwatch, 1.85-inch AMOLED', 'Noise', 2799, 53, 4.2, 34560, 'AMOLED display|BT calling|100+ sports modes'],
      ['Fire-Boltt Ninja Call Pro Plus, 1.83-inch Display', 'Fire-Boltt', 1299, 71, 4.0, 67890, 'BT calling|120+ sports modes|IP67 rating'],
      ['boAt Wave Sigma 3 with 2.01-inch HD Display', 'boAt', 1499, 62, 4.1, 45670, '2.01-inch HD display|BT calling|700+ active modes'],
      ['Apple Watch SE (2nd Gen) GPS 40mm', 'Apple', 24900, 17, 4.6, 18760, 'Retina display|Crash detection|Heart-rate tracking'],
      ['Samsung Galaxy Watch6 Bluetooth 44mm', 'Samsung', 24999, 38, 4.5, 9870, 'BioActive sensor|Sleep coaching|Sapphire crystal glass'],
      ['Amazfit GTS 4 Mini Smartwatch', 'Amazfit', 5999, 40, 4.4, 7650, '1.65-inch AMOLED|5-satellite GPS|15-day battery'],
      ['Fastrack Reflex Vox Smartwatch with BT Calling', 'Fastrack', 1995, 50, 4.1, 23450, 'BT calling|SpO2 tracking|IP68 rating'],
      ['Titan Connected X Smartwatch, AMOLED Display', 'Titan', 6995, 30, 4.3, 5430, 'AMOLED display|BT calling|Premium metal body'],
      ['NoiseFit Halo Plus with 1.46-inch AMOLED', 'Noise', 3499, 50, 4.3, 12340, '1.46-inch AMOLED|Metallic build|BT calling'],
      ['boAt Xtend Pro with Alexa Built-in', 'boAt', 2999, 57, 4.2, 18760, 'Alexa built-in|1.78-inch AMOLED|BT calling'],
      ['Fitbit Versa 4 Fitness Smartwatch', 'Fitbit', 16999, 26, 4.4, 6540, 'Built-in GPS|40+ exercise modes|6+ day battery'],
      ['Crossbeats Orbit Pro Smartwatch', 'Crossbeats', 2499, 58, 4.1, 8760, '1.43-inch AMOLED|BT calling|AI voice assistant'],
      ['Pebble Cosmos Grande Smartwatch', 'Pebble', 1799, 64, 4.0, 11230, '1.83-inch display|BT calling|Health suite'],
    ],
  },
  {
    categoryname: 'Fashion & Lifestyle',
    slug: 'fashion-lifestyle',
    description: 'Clothing, footwear, watches and accessories for men and women',
    badge: 'Season sale',
    icon: '👕',
    detailsSuffix: 'Easy 7-day size exchange. Price inclusive of all taxes.',
    products: [
      ['Allen Solly Men Regular Fit Cotton Casual Shirt', 'Allen Solly', 1099, 50, 4.2, 23450, '100% cotton|Regular fit|Machine washable'],
      ['Van Heusen Men Slim Fit Formal Shirt', 'Van Heusen', 1299, 46, 4.3, 18760, 'Wrinkle-free fabric|Slim fit|Cotton rich'],
      ['Levi\'s Men 511 Slim Fit Jeans', 'Levi\'s', 2299, 42, 4.4, 34560, 'Stretch denim|Slim tapered fit|Mid-rise waist'],
      ['Puma Men Running Shoes, Softride Enzo', 'Puma', 2799, 44, 4.3, 28760, 'Softride cushioning|Breathable mesh|Rubber outsole'],
      ['Adidas Men Ultraboost Light Running Shoes', 'Adidas', 11999, 33, 4.6, 9870, 'BOOST midsole|Primeknit upper|Continental rubber outsole'],
      ['Nike Women Revolution 7 Running Shoes', 'Nike', 3695, 26, 4.4, 12340, 'Soft foam cushioning|Breathable upper|Durable outsole'],
      ['Fastrack Analog Watch for Men, Black Dial', 'Fastrack', 1495, 40, 4.3, 45670, 'Water resistant 50m|Leather strap|1-year warranty'],
      ['Titan Karishma Analog Watch for Women', 'Titan', 2995, 25, 4.5, 7650, 'Mother-of-pearl dial|Stainless steel strap|Water resistant'],
      ['Wildcraft 45L Water Resistant Laptop Backpack', 'Wildcraft', 1499, 50, 4.4, 32150, '45L capacity|Padded laptop sleeve|Rain cover included'],
      ['American Tourister 68cm Hard Trolley Bag', 'American Tourister', 3799, 57, 4.4, 21340, 'Polycarbonate shell|TSA lock|360-degree spinner wheels'],
      ['Jockey Men Cotton Boxer Briefs, Pack of 3', 'Jockey', 749, 25, 4.4, 67890, 'Combed cotton|StayFresh treatment|Anti-roll waistband'],
      ['Biba Women Straight Kurta with Palazzo', 'Biba', 1999, 50, 4.3, 15430, 'Cotton fabric|Straight fit|Festive print'],
      ['Ray-Ban Aviator Classic Sunglasses', 'Ray-Ban', 7290, 19, 4.6, 8760, 'G-15 green lenses|Gold metal frame|100% UV protection'],
    ],
  },
  {
    categoryname: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    description: 'Skincare, haircare, grooming and personal care essentials',
    badge: 'Buy 2 get 1',
    icon: '💄',
    detailsSuffix: '100% genuine products. Price inclusive of all taxes.',
    products: [
      ['Mamaearth Vitamin C Face Wash 100ml', 'Mamaearth', 259, 26, 4.2, 67890, 'Vitamin C + turmeric|Paraben free|For all skin types'],
      ['Minimalist 10% Niacinamide Face Serum 30ml', 'Minimalist', 545, 9, 4.4, 45670, '10% niacinamide|Reduces blemishes|Fragrance free'],
      ['Lakme Absolute Perfect Radiance Day Cream 50g', 'Lakme', 399, 20, 4.1, 23450, 'SPF 30 PA++|Vitamin B3|For glowing skin'],
      ['Philips BT3101 Beard Trimmer, 60 Min Runtime', 'Philips', 1195, 40, 4.3, 87650, '60-min cordless use|20 length settings|Skin-friendly blades'],
      ['Mi Beard Trimmer 2C with Fast Charging', 'Mi', 999, 38, 4.2, 54320, '90-min runtime|40 length settings|IPX7 washable'],
      ['Dyson Supersonic Hair Dryer', 'Dyson', 32900, 8, 4.7, 6540, 'Intelligent heat control|Fast drying|Magnetic attachments'],
      ['Philips HP8120 Hair Dryer 1200W', 'Philips', 895, 36, 4.3, 76540, '1200W gentle drying|3 heat settings|Cool shot'],
      ['Nivea Body Lotion, Aloe Hydration 400ml', 'Nivea', 299, 33, 4.4, 45670, '48-hour moisture|Aloe vera extracts|Non-greasy'],
      ['The Man Company Beard Oil 30ml', 'The Man Company', 299, 40, 4.2, 32150, 'Argan + almond oil|Softens beard|Non-sticky'],
      ['WOW Skin Science Onion Hair Oil 200ml', 'WOW', 399, 43, 4.1, 54320, 'Red onion extract|Reduces hair fall|No mineral oil'],
      ['Cetaphil Gentle Skin Cleanser 250ml', 'Cetaphil', 449, 18, 4.5, 34560, 'Dermatologist recommended|Soap free|For sensitive skin'],
      ['Oral-B Pro 1000 Electric Toothbrush', 'Oral-B', 3299, 34, 4.5, 12340, '3D cleaning action|Pressure sensor|2-min timer'],
      ['Fogg Scent Intensio Perfume 100ml', 'Fogg', 499, 38, 4.1, 28760, 'Long-lasting fragrance|No gas perfume|For men'],
    ],
  },
  {
    categoryname: 'Books & Media',
    slug: 'books-media',
    description: 'Bestselling books, exam guides, stationery and media essentials',
    badge: 'Bestsellers',
    icon: '📚',
    detailsSuffix: 'Price inclusive of all taxes. Easy returns within 7 days.',
    products: [
      ['Atomic Habits by James Clear (Paperback)', 'Penguin', 499, 38, 4.7, 128540, 'Tiny changes, remarkable results|International bestseller|English paperback'],
      ['The Psychology of Money by Morgan Housel', 'Jaico', 299, 40, 4.6, 98760, 'Timeless lessons on wealth|19 short stories|English paperback'],
      ['Rich Dad Poor Dad by Robert Kiyosaki', 'Plata', 349, 42, 4.5, 87650, 'Personal finance classic|Updated edition|English paperback'],
      ['NCERT Class 10 Science Textbook', 'NCERT', 145, 19, 4.6, 45670, 'Latest CBSE syllabus|Official NCERT edition|Hindi/English medium'],
      ['Quantitative Aptitude for Competitive Exams by R.S. Aggarwal', 'S Chand', 545, 27, 4.5, 67890, 'For SSC, banking and railways|Fully solved examples|Latest edition'],
      ['Indian Polity by M. Laxmikanth, 7th Edition', 'McGraw Hill', 895, 25, 4.7, 34560, 'UPSC civil services guide|Updated 7th edition|Chapter-wise MCQs'],
      ['Wings of Fire: An Autobiography of A.P.J. Abdul Kalam', 'Universities Press', 299, 34, 4.7, 76540, 'Inspiring autobiography|25th anniversary edition|English paperback'],
      ['The Alchemist by Paulo Coelho', 'HarperCollins', 299, 25, 4.5, 65430, 'International bestseller|Fable about following dreams|English paperback'],
      ['Classmate Long Notebook, Pack of 6, 200 Pages', 'Classmate', 399, 33, 4.4, 23450, '200 ruled pages each|Smooth writing paper|Pack of 6'],
      ['Faber-Castell Colour Pencils, Set of 24', 'Faber-Castell', 249, 29, 4.5, 18760, '24 vibrant shades|Break-resistant leads|Tin box'],
      ['Amazon Kindle Paperwhite (16GB, 6.8-inch Display)', 'Amazon', 16999, 11, 4.7, 28760, 'Glare-free display|Waterproof IPX8|Weeks of battery'],
      ['Ikigai: The Japanese Secret to a Long Life', 'Penguin', 399, 33, 4.5, 87650, 'Japanese philosophy of purpose|International bestseller|Hardcover'],
      ['Sapiens: A Brief History of Humankind by Yuval Noah Harari', 'Vintage', 499, 38, 4.6, 54320, '1 million copies in India|History of humankind|English paperback'],
    ],
  },
  {
    categoryname: 'Sports & Fitness',
    slug: 'sports-fitness',
    description: 'Fitness equipment, yoga gear, cycles and outdoor sports essentials',
    badge: 'Fitness fest',
    icon: '🏋️',
    detailsSuffix: 'Price inclusive of all taxes. Easy returns within 7 days.',
    products: [
      ['Boldfit Anti-Skid Yoga Mat 6mm with Strap', 'Boldfit', 549, 63, 4.2, 87650, '6mm cushioning|Anti-skid surface|Carry strap included'],
      ['Kore PVC Hex Dumbbells 5kg Pair', 'Kore', 799, 47, 4.3, 45670, 'Hex shape, no rolling|PVC coated|Pair of 5kg'],
      ['Strauss Resistance Bands Set of 5', 'Strauss', 399, 60, 4.1, 34560, '5 resistance levels|Natural latex|Carry pouch included'],
      ['SG Kashmir Willow Cricket Bat, Full Size', 'SG', 1499, 40, 4.3, 23450, 'Kashmir willow|Full size SH|With bat cover'],
      ['Nivia Storm Football, Size 5', 'Nivia', 649, 35, 4.2, 18760, 'Machine stitched|All-weather play|Size 5'],
      ['Yonex GR 303 Badminton Racquet, Pack of 2', 'Yonex', 1290, 36, 4.4, 28760, 'Aluminium frame|Pack of 2 with cover|Isometric head'],
      ['Hero Sprint MTB Cycle 27.5T, 21 Gear', 'Hero', 12499, 29, 4.1, 6540, '21-speed Shimano gears|Front suspension|Dual disc brakes'],
      ['Boldfit Gym Gloves with Wrist Support', 'Boldfit', 349, 56, 4.2, 32150, 'Wrist support strap|Breathable mesh|Anti-slip palm'],
      ['Speedo Hydrospex Classic Swimming Goggles', 'Speedo', 895, 25, 4.4, 9870, 'Anti-fog lenses|UV protection|Adjustable strap'],
      ['Wildcraft 60L Rucksack for Trekking', 'Wildcraft', 2499, 50, 4.4, 12340, '60L capacity|Rain cover|Padded shoulder straps'],
      ['Cosco Fitness Skipping Rope with Counter', 'Cosco', 299, 40, 4.0, 15430, 'Digital counter|Adjustable length|Foam handles'],
      ['Lifelong LLTM09 Treadmill for Home, 4 HP Peak', 'Lifelong', 24999, 44, 4.2, 8760, '4 HP peak motor|12 preset programs|Foldable design'],
      ['Nivia Carbonite Skating Shoes, Adjustable', 'Nivia', 1499, 38, 4.1, 7650, 'Adjustable sizing|PU wheels|Secure buckle closure'],
    ],
  },
  {
    categoryname: 'Grocery & Gourmet',
    slug: 'grocery-gourmet',
    description: 'Daily groceries, staples, snacks and gourmet food delivered fresh',
    badge: 'Daily essentials',
    icon: '🛒',
    detailsSuffix: 'FSSAI-compliant packing. Best before date printed on pack.',
    products: [
      ['Tata Salt Iodised, 1kg', 'Tata', 28, 12, 4.6, 128540, 'Iodised salt|Vacuum evaporated|Daily essential'],
      ['Aashirvaad Shudh Chakki Atta, 10kg', 'Aashirvaad', 445, 17, 4.5, 87650, '100% whole wheat|Chakki ground|Soft rotis'],
      ['Fortune Sunlite Refined Sunflower Oil, 5L', 'Fortune', 699, 22, 4.4, 65430, 'Light and healthy|Vitamin A, D, E|5L jar'],
      ['Tata Tea Gold, 1kg', 'Tata Tea', 499, 23, 4.5, 54320, '15% long leaves|Rich aroma|1kg pack'],
      ['Nescafe Classic Instant Coffee, 200g Jar', 'Nescafe', 545, 21, 4.6, 76540, '100% pure coffee|Rich aroma|200g glass jar'],
      ['Amul Pure Ghee, 1L Tin', 'Amul', 649, 13, 4.7, 98760, 'Pure cow ghee|Rich flavour|1L tin'],
      ['Haldiram\'s Nagpur Aloo Bhujia, 1kg', 'Haldiram\'s', 249, 17, 4.5, 45670, 'Crispy potato snack|Family pack 1kg|Tea-time favourite'],
      ['Maggi 2-Minute Masala Noodles, Pack of 12', 'Maggi', 168, 12, 4.6, 128540, 'Masala flavour|Pack of 12|Ready in 2 minutes'],
      ['Daawat Rozana Basmati Rice, 5kg', 'Daawat', 449, 25, 4.4, 34560, 'Long grain basmati|Daily use pack|5kg'],
      ['Organic Tattva Turmeric Powder, 500g', 'Organic Tattva', 199, 33, 4.4, 23450, 'Certified organic|High curcumin|500g pack'],
      ['Kissan Mixed Fruit Jam, 700g', 'Kissan', 175, 22, 4.4, 28760, 'Real fruit pieces|700g jar|Kids favourite'],
      ['Britannia Good Day Cashew Cookies, 600g', 'Britannia', 110, 15, 4.5, 67890, 'Cashew cookies|Family pack|600g'],
      ['Dabur Honey, 1kg, 100% Pure', 'Dabur', 399, 33, 4.4, 45670, '100% pure honey|No sugar adulteration|1kg bottle'],
    ],
  },
  {
    categoryname: 'Gaming',
    slug: 'gaming',
    description: 'Consoles, controllers, gaming accessories and PC gaming gear',
    badge: 'Gamer zone',
    icon: '🎮',
    detailsSuffix: 'Price inclusive of all taxes. 1-year brand warranty where applicable.',
    products: [
      ['Sony PlayStation 5 Slim Console (Disc Edition)', 'Sony', 49990, 9, 4.8, 12340, '1TB SSD storage|4K 120fps gaming|DualSense controller included'],
      ['Sony DualSense Wireless Controller for PS5, White', 'Sony', 5490, 15, 4.7, 23450, 'Haptic feedback|Adaptive triggers|Built-in microphone'],
      ['Microsoft Xbox Wireless Controller, Carbon Black', 'Microsoft', 5290, 20, 4.6, 18760, 'Hybrid D-pad|Bluetooth + USB-C|40-hour battery'],
      ['Redgear Pro Wireless Gamepad for PC', 'Redgear', 1299, 48, 4.3, 45670, '2.4GHz wireless|Dual vibration motors|10m range'],
      ['Logitech G304 Lightspeed Wireless Gaming Mouse', 'Logitech', 2795, 30, 4.6, 34560, '12,000 DPI HERO sensor|1ms Lightspeed|250-hour battery'],
      ['Razer BlackShark V2 X Gaming Headset', 'Razer', 4499, 36, 4.5, 15430, '7.1 surround sound|50mm drivers|HyperClear mic'],
      ['Cosmic Byte CB-GK-18 Mechanical Gaming Keyboard', 'Cosmic Byte', 1999, 50, 4.3, 28760, 'Outemu blue switches|RGB backlight|Aluminium body'],
      ['EvoFox Elite X2 Wireless Controller for PC/Android', 'EvoFox', 1499, 46, 4.2, 21340, 'Hall-effect triggers|40-hour battery|Turbo mode'],
      ['Ant Esports GM320 RGB Gaming Mouse', 'Ant Esports', 799, 47, 4.2, 32150, '12,800 DPI|RGB lighting|8 programmable buttons'],
      ['Nintendo Switch OLED Model, White', 'Nintendo', 32999, 8, 4.8, 8760, '7-inch OLED screen|64GB storage|Handheld + docked play'],
      ['EA Sports FC 25 for PS5', 'Electronic Arts', 3999, 20, 4.4, 9870, 'Latest football season|Ultimate Team|PS5 disc edition'],
      ['Green Soul Monster Ultimate Gaming Chair', 'Green Soul', 14990, 40, 4.3, 6540, '4D armrests|Premium PU leather|Reclines 180 degrees'],
      ['Portronics My Buddy K Laptop Cooling Pad', 'Portronics', 999, 50, 4.1, 12340, 'Dual cooling fans|Adjustable height|USB powered'],
    ],
  },
  {
    categoryname: 'Baby Care',
    slug: 'baby-care',
    description: 'Diapers, feeding, skincare and essentials for babies and toddlers',
    badge: 'Mom approved',
    icon: '👶',
    detailsSuffix: 'Gentle and safe for babies. Price inclusive of all taxes.',
    products: [
      ['Pampers All Round Protection Diapers, Medium, 76 Count', 'Pampers', 1099, 31, 4.5, 87650, 'Up to 12 hours dryness|Anti-rash blanket|76 pants'],
      ['Himalaya Baby Lotion, 400ml', 'Himalaya', 275, 24, 4.5, 65430, 'Olive oil + almond oil|24-hour moisture|Clinically tested'],
      ['Johnson\'s Baby Shampoo, 500ml', 'Johnson\'s', 399, 20, 4.6, 54320, 'No more tears formula|Gentle cleansing|500ml bottle'],
      ['Philips Avent Anti-Colic Feeding Bottle, 260ml', 'Philips Avent', 545, 18, 4.5, 23450, 'Anti-colic valve|BPA free|260ml capacity'],
      ['Mee Mee Baby Diaper Rash Cream, 100g', 'Mee Mee', 199, 29, 4.3, 18760, 'Zinc oxide protection|Soothes rash|100g tube'],
      ['LuvLap Baby Stroller with Reversible Handle', 'LuvLap', 4999, 44, 4.3, 9870, 'Reversible handle|5-point harness|One-hand fold'],
      ['Chicco Baby Moments Body Wash, 500ml', 'Chicco', 449, 18, 4.4, 12340, 'No tears formula|Natural ingredients|500ml'],
      ['MamyPoko Pants Extra Absorb, Large, 62 Count', 'MamyPoko', 899, 36, 4.4, 76540, 'Up to 12 hours absorbency|Crisscross absorbent sheet|62 pants'],
      ['Fisher-Price Kick and Play Piano Gym', 'Fisher-Price', 3499, 30, 4.6, 8760, 'Musical piano keys|5 hanging toys|Grows with baby'],
      ['Sebamed Baby Cleansing Bar, 100g', 'Sebamed', 285, 16, 4.5, 34560, 'pH 5.5 balanced|Soap free|100g bar'],
      ['Babyhug Cotton Jhablas, Pack of 5, 0-3 Months', 'Babyhug', 599, 40, 4.3, 28760, '100% cotton|Front open design|Pack of 5'],
      ['Pigeon Manual Breast Pump, BPA Free', 'Pigeon', 1899, 27, 4.2, 6540, 'Gentle suction|BPA free|Compact and quiet'],
      ['Nestle Cerelac Wheat Apple Stage 1, 300g', 'Nestle', 329, 14, 4.6, 45670, 'Iron-fortified cereal|Stage 1, 6+ months|300g pack'],
    ],
  },
  {
    categoryname: 'Pet Supplies',
    slug: 'pet-supplies',
    description: 'Food, toys, grooming and care essentials for dogs, cats and more',
    badge: 'Pet favourites',
    icon: '🐾',
    detailsSuffix: 'Price inclusive of all taxes. Easy returns within 7 days.',
    products: [
      ['Pedigree Adult Dry Dog Food, Chicken and Vegetables, 10kg', 'Pedigree', 2199, 27, 4.5, 45670, 'Complete nutrition|Shiny coat formula|10kg pack'],
      ['Whiskas Adult Cat Food, Ocean Fish, 7kg', 'Whiskas', 1799, 28, 4.4, 34560, 'Crunchy kibbles|Taurine for eye health|7kg pack'],
      ['Drools Puppy Dry Dog Food, Chicken and Egg, 3kg', 'Drools', 749, 25, 4.3, 28760, 'Real chicken protein|DHA for brain development|3kg pack'],
      ['Purepet Ocean Fish Adult Cat Food, 3kg', 'Purepet', 649, 24, 4.2, 23450, 'Ocean fish flavour|Taurine enriched|3kg pack'],
      ['BarkButler FOFOS Rope Toy for Dogs', 'BarkButler', 399, 33, 4.3, 12340, 'Durable cotton rope|Dental cleaning|For medium dogs'],
      ['Trixie Cat Scratching Post with Toy Ball', 'Trixie', 1499, 40, 4.2, 8760, 'Sisal scratching surface|Sturdy base|Hanging toy ball'],
      ['Himalaya Erina-EP Tick and Flea Shampoo, 200ml', 'Himalaya', 299, 25, 4.3, 18760, 'Tick and flea control|Herbal formula|200ml bottle'],
      ['Savic Nestor Cat Litter Tray with Rim', 'Savic', 899, 31, 4.4, 6540, 'High rim, less spillage|Easy to clean|For all cat sizes'],
      ['Pedigree Dentastix Dog Treats, 720g', 'Pedigree', 549, 21, 4.5, 32150, 'Dental care sticks|Reduces tartar build-up|720g pack'],
      ['Chip Chops Chicken Tenders Dog Treats, 70g', 'Chip Chops', 199, 33, 4.4, 15430, 'Real chicken tenders|High protein|70g pack'],
      ['PetSafe Drinkwell Pet Water Fountain, 1.5L', 'PetSafe', 3499, 30, 4.3, 5430, 'Free-falling stream|Charcoal filter|1.5L capacity'],
      ['Foodie Puppies Stainless Steel Dog Bowl, Set of 2', 'Foodie Puppies', 449, 44, 4.3, 9870, 'Rust-free steel|Anti-skid base|Set of 2'],
      ['Taiyo Pluss Discovery Fish Food Pellets, 330g', 'Taiyo', 299, 25, 4.2, 7650, 'Floating pellets|Colour enhancing|330g jar'],
    ],
  },
  {
    categoryname: 'Automotive',
    slug: 'automotive',
    description: 'Car and bike accessories, care products and riding gear',
    badge: 'Drive ready',
    icon: '🚗',
    detailsSuffix: 'Price inclusive of all taxes. Easy returns within 7 days.',
    products: [
      ['Qubo Car Dash Cam Pro 3K with GPS', 'Qubo', 7990, 38, 4.4, 12340, '3K recording|Built-in GPS|Wi-Fi app control'],
      ['Portronics CarPower 60W Fast Car Charger', 'Portronics', 699, 53, 4.3, 45670, '60W dual output|Type-C PD + USB|Metal body'],
      ['3M Car Care Dashboard Dresser, 250ml', '3M', 299, 25, 4.4, 23450, 'Restores shine|UV protection|250ml spray'],
      ['Michelin High Power Tyre Inflator, 12V', 'Michelin', 2499, 38, 4.3, 18760, 'Digital pressure gauge|Auto shut-off|12V DC powered'],
      ['Vega Crux ISI Certified Open Face Helmet', 'Vega', 1095, 27, 4.2, 34560, 'ISI certified|Scratch-resistant visor|Quick-release buckle'],
      ['Studds Ninja Elite Full Face Helmet', 'Studds', 1895, 24, 4.3, 28760, 'ISI certified|Aerodynamic design|Hypoallergenic liner'],
      ['Elegant Car Seat Cover Set, Universal Fit', 'Elegant', 3499, 42, 4.1, 9870, 'Universal fit|Leatherette finish|Full set for 5 seats'],
      ['Bergmann Typhoon Car Vacuum Cleaner', 'Bergmann', 1799, 40, 4.2, 15430, 'High suction power|HEPA filter|5m cord'],
      ['Motul 7100 4T 10W-40 Synthetic Engine Oil, 1L', 'Motul', 1099, 21, 4.6, 21340, '100% synthetic|Ester technology|1L pack'],
      ['Waxpol Car Polish Wax, 200g', 'Waxpol', 249, 29, 4.3, 12340, 'Carnauba wax|Mirror shine|200g tin'],
      ['Generic Magnetic Car Mobile Holder, Dashboard Mount', 'STRIFF', 399, 60, 4.1, 67890, 'Strong magnets|360-degree rotation|One-hand use'],
      ['AmazonBasics Microfiber Cleaning Cloth, Pack of 12', 'AmazonBasics', 499, 50, 4.4, 45670, 'Lint-free microfiber|Pack of 12|Reusable and washable'],
      ['Bosch Clear Advantage Wiper Blade, 24 Inch', 'Bosch', 549, 31, 4.4, 8760, 'Graphite-coated rubber|Streak-free wipe|24-inch blade'],
    ],
  },
  {
    categoryname: 'Furniture',
    slug: 'furniture',
    description: 'Sofas, beds, chairs, tables and storage furniture for every room',
    badge: 'Home makeover',
    icon: '🛋️',
    detailsSuffix: 'Free delivery and basic assembly where applicable.',
    products: [
      ['Wakefit Taurus Engineered Wood Study Table', 'Wakefit', 4999, 44, 4.3, 12340, 'Engineered wood|Spacious tabletop|DIY assembly'],
      ['Nilkamal Plastic Chair, Set of 4, Brown', 'Nilkamal', 3199, 36, 4.2, 23450, 'Sturdy plastic build|Set of 4|Indoor-outdoor use'],
      ['Green Soul Vienna Office Chair with Lumbar Support', 'Green Soul', 8990, 40, 4.4, 18760, 'Lumbar support|3D armrests|Breathable mesh back'],
      ['Solimo Engineered Wood 4-Door Wardrobe', 'Solimo', 12999, 48, 4.1, 6540, '4-door storage|Hanging + shelf space|Engineered wood'],
      ['Wakefit 3-Seater Fabric Sofa, Grey', 'Wakefit', 18999, 37, 4.3, 5430, 'High-resilience foam|Removable covers|Solid wood frame'],
      ['Nilkamal Freedom Mini Storage Cabinet', 'Nilkamal', 2499, 38, 4.2, 34560, 'Multi-purpose storage|Lockable doors|Easy assembly'],
      ['Durian Queen Size Bed with Box Storage', 'Durian', 24990, 38, 4.4, 4320, 'Hydraulic box storage|Engineered wood|Queen size'],
      ['Urban Ladder Apollo 6-Seater Dining Table Set', 'Urban Ladder', 34999, 30, 4.5, 3210, 'Solid sheesham wood|6 cushioned chairs|Natural finish'],
      ['Amazon Brand Solimo Plastic Shoe Rack, 4 Shelves', 'Solimo', 1199, 52, 4.1, 28760, '4-tier storage|Holds 12 pairs|Compact design'],
      ['Wakefit Memory Foam Mattress, Queen Size, 6 Inch', 'Wakefit', 8999, 55, 4.4, 45670, 'Memory foam comfort|10-year warranty|Queen 78x60 inch'],
      ['Home Centre Wooden Coffee Table', 'Home Centre', 5999, 40, 4.3, 7650, 'Solid wood top|Lower shelf storage|Walnut finish'],
      ['Nilkamal Folding Table for Home and Office', 'Nilkamal', 2199, 45, 4.2, 15430, 'Foldable design|Powder-coated frame|Multipurpose use'],
      ['DeckUp Plank Engineered Wood TV Unit', 'DeckUp', 6499, 46, 4.2, 9870, 'Fits up to 55-inch TV|Cable management|Engineered wood'],
    ],
  },
]

export const CATALOG_CATEGORIES: CatalogCategorySeed[] = CATEGORY_SPECS.map((spec, index) => ({
  categoryname: spec.categoryname,
  description: spec.description,
  slug: spec.slug,
  badge: spec.badge,
  displayorder: index + 1,
  icon: spec.icon,
  isactive: true,
}))

function buildProducts(): CatalogProductSeed[] {
  const products: CatalogProductSeed[] = []
  const usedSlugs = new Set<string>()
  let globalIndex = 0

  for (const category of CATEGORY_SPECS) {
    category.products.forEach((spec, indexInCategory) => {
      const [productname, brand, price, targetDiscount, starrating, ratingscount, features] = spec
      const keyfeatures = features.split('|').map((f) => f.trim())
      const oldprice = deriveOldPrice(price, targetDiscount)

      let slug = slugify(productname)
      if (usedSlugs.has(slug)) slug = `${slug}-${slugify(brand)}`
      usedSlugs.add(slug)

      // Deterministic pseudo-varied stock in 5..500.
      const stock = 5 + ((globalIndex * 37 + indexInCategory * 11) % 496)
      // Free delivery mostly at/above the ₹499 threshold.
      const freedelivery =
        price >= 999 ? true : price >= 499 ? globalIndex % 7 !== 0 : globalIndex % 5 === 0

      products.push({
        categorySlug: category.slug,
        productname,
        brand,
        description: `${productname} by ${brand}. ${keyfeatures.join('. ')}. A dependable pick for everyday Indian homes, backed by easy returns and service support.`,
        badge: BADGES[globalIndex % BADGES.length],
        price,
        oldprice,
        discountpercent: discountPercent(price, oldprice),
        starrating,
        ratingscount,
        stock,
        freedelivery,
        slug,
        imageurl: '',
        isactive: true,
        keyfeatures,
        productdetails: `${productname} (${brand}). Key features: ${keyfeatures.join('; ')}. ${category.detailsSuffix}`,
      })
      globalIndex += 1
    })
  }

  return products
}

export const CATALOG_PRODUCTS: CatalogProductSeed[] = buildProducts()

/** Validate the seed data; returns a list of problems (empty when valid). */
export function validateCatalog(
  categories: CatalogCategorySeed[] = CATALOG_CATEGORIES,
  products: CatalogProductSeed[] = CATALOG_PRODUCTS
): string[] {
  const problems: string[] = []
  const categorySlugs = new Set<string>()
  for (const category of categories) {
    if (categorySlugs.has(category.slug)) problems.push(`duplicate category slug ${category.slug}`)
    categorySlugs.add(category.slug)
    if (category.description.length > 100) {
      problems.push(`category ${category.slug} description over 100 chars`)
    }
    if (category.icon.length > 10) problems.push(`category ${category.slug} icon over 10 chars`)
  }

  const productSlugs = new Set<string>()
  const perCategory = new Map<string, number>()
  for (const product of products) {
    if (productSlugs.has(product.slug)) problems.push(`duplicate product slug ${product.slug}`)
    productSlugs.add(product.slug)
    if (!categorySlugs.has(product.categorySlug)) {
      problems.push(`product ${product.slug} has unknown category ${product.categorySlug}`)
    }
    perCategory.set(product.categorySlug, (perCategory.get(product.categorySlug) ?? 0) + 1)
    if (product.oldprice <= product.price) problems.push(`product ${product.slug} oldprice <= price`)
    if (Math.abs(product.discountpercent - discountPercent(product.price, product.oldprice)) > 1) {
      problems.push(`product ${product.slug} discountpercent inconsistent`)
    }
    if (product.starrating < 3.8 || product.starrating > 4.9) {
      problems.push(`product ${product.slug} starrating out of range`)
    }
    if (product.stock < 5 || product.stock > 500) {
      problems.push(`product ${product.slug} stock out of range`)
    }
    if (product.imageurl) problems.push(`product ${product.slug} must not seed an image URL`)
  }

  for (const category of categories) {
    const count = perCategory.get(category.slug) ?? 0
    if (count < 12) problems.push(`category ${category.slug} has only ${count} products`)
  }

  return problems
}
