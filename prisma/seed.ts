/* Sri Vrinda - Database Seeder
   Run: bun prisma/seed.ts (after bun run db:push) */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'fs'

const db = new PrismaClient()
const pool = JSON.parse(readFileSync('.zimages/pool.json', 'utf8'))
const img = (k: string, i: number) => pool[k]?.[i]?.u

const hash = (p: string) => bcrypt.hashSync(p, 10)

async function main() {
  // wipe
  await db.activityLog.deleteMany()
  await db.orderEvent.deleteMany()
  await db.orderItem.deleteMany()
  await db.order.deleteMany()
  await db.cartItem.deleteMany()
  await db.cart.deleteMany()
  await db.review.deleteMany()
  await db.wishlistItem.deleteMany()
  await db.coupon.deleteMany()
  await db.newsletterSubscriber.deleteMany()
  await db.contactMessage.deleteMany()
  await db.address.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.setting.deleteMany()
  await db.user.deleteMany()

  // ---------- USERS ----------
  const superAdmin = await db.user.create({
    data: {
      name: 'Sri Vrinda Admin', email: 'admin@srivrinda.com',
      passwordHash: hash('Admin@123'), phone: '+91 98100 00001',
      role: 'ADMIN', permissions: 'full',
    },
  })
  const uploadStaff = await db.user.create({
    data: {
      name: 'Riya Sharma', email: 'products@srivrinda.com',
      passwordHash: hash('Staff@123'), phone: '+91 98100 00002',
      role: 'ADMIN', permissions: 'products',
    },
  })
  const orderStaff = await db.user.create({
    data: {
      name: 'Kabir Mehta', email: 'orders@srivrinda.com',
      passwordHash: hash('Staff@123'), phone: '+91 98100 00003',
      role: 'ADMIN', permissions: 'products,orders,customers',
    },
  })
  const customer = await db.user.create({
    data: {
      name: 'Ishika Verma', email: 'ishika@demo.com',
      passwordHash: hash('Demo@123'), phone: '+91 98100 12345',
      role: 'CUSTOMER', permissions: '',
    },
  })
  const customer2 = await db.user.create({
    data: {
      name: 'Ananya Rao', email: 'ananya@demo.com',
      passwordHash: hash('Demo@123'), phone: '+91 98200 54321',
      role: 'CUSTOMER', permissions: '',
    },
  })
  await db.address.create({
    data: {
      userId: customer.id, label: 'Home', fullName: 'Ishika Verma', phone: '+91 98100 12345',
      line1: '12, Rose Villa, Greater Kailash II', city: 'New Delhi', state: 'Delhi',
      pincode: '110048', isDefault: true,
    },
  })

  // ---------- CATEGORIES ----------
  const cat = (name: string, slug: string, tagline: string, description: string, image: string, sortOrder: number) =>
    db.category.create({ data: { name, slug, tagline, description, image, sortOrder, featured: true } })

  const lehenga = await cat('Lehenga', 'lehenga', 'Hand-crafted bridal dreams', 'Heirloom lehengas hand-embroidered by master karigars — zardozi, gota patti and resham work on the finest silks.', img('lehengas', 4), 1)
  const saree = await cat('Sarees', 'sarees', 'Six yards of grace', 'Kanjivarams, Banarasis and modern organzas — drape tradition with a contemporary soul.', img('sarees', 11), 2)
  const suit = await cat('Suits', 'suits', 'Regal silhouettes', 'Anarkalis, shararas and designer suits crafted for mehendi mornings and grand sangeets.', img('suits', 11), 3)
  const indowestern = await cat('Indowestern', 'indowestern', 'East meets West', 'Fusion ensembles for the modern bride — drape gowns, capes and pre-draped sarees.', img('indowestern', 9), 4)
  const gown = await cat('Gown', 'gown', 'Red-carpet royalty', 'Couture gowns in sequin, tulle and satin for receptions and cocktail soirees.', img('gowns', 3), 5)
  const accessory = await cat('Bridal', 'bridal', 'Heirloom bridal couture', 'Signature bridal ensembles, zardozi lehengas and curated bridal trousseaus for your wedding day.', img('accessories', 11), 6)
  await cat("Women's Wear", 'womens-wear', 'Curated festive & occasion wear', "Complete collection of SriVrinda Fashion women's wear — lehengas, sarees, suits, gowns and indowestern silhouettes.", img('sarees', 0), 7)

  // ---------- PRODUCTS ----------
  type P = {
    name: string, slug: string, sku: string, cat: string, catSlug: string, price: number, mrp: number,
    fabric: string, work: string, occasion: string, desc: string, images: string[], sizes: string[],
    colors: string[], stock: number, featured: boolean, isNew: boolean, rating: number, reviewCount: number, sold: number
  }
  const products: P[] = [
    // LEHENGAS
    { name: 'Raajkumari Crimson Bridal Lehenga', slug: 'raajkumari-crimson-bridal-lehenga', sku: 'SV-LH-001', cat: lehenga.id, catSlug: 'lehengas',
      price: 89500, mrp: 124900, fabric: 'Raw Silk & Velvet', work: 'Zardozi & Dabka Handwork', occasion: 'Wedding',
      desc: 'A deep crimson bridal lehenga fit for royalty. Our karigars spend over 400 hours perfecting the zardozi vines that cascade across the flared skirt, paired with a scalloped velvet dupatta finished with gold gota edging. The set includes blouse, lehenga and two dupattas.',
      images: [img('lehengas', 0), img('lehengas', 1), img('lehengas', 2)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Crimson Red'], stock: 12, featured: true, isNew: true, rating: 5, reviewCount: 3, sold: 18 },
    { name: 'Mehr Pastel Rose Lehenga', slug: 'mehr-pastel-rose-lehenga', sku: 'SV-LH-002', cat: lehenga.id, catSlug: 'lehengas',
      price: 72000, mrp: 99500, fabric: 'Organza & Raw Silk', work: 'Thread & Sequin Embroidery', occasion: 'Mehendi / Sangeet',
      desc: 'Blush pastel rose tones with hand-embroidered florals scattered like a garden at dawn. Feather-light organza skirt with a silk-lined blouse, this lehenga moves with you through every twirl of the sangeet night.',
      images: [img('pastel', 0), img('pastel', 1), img('pastel', 4)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Blush Pink'], stock: 8, featured: true, isNew: true, rating: 4.8, reviewCount: 2, sold: 11 },
    { name: 'Noor Ivory Zari Lehenga', slug: 'noor-ivory-zari-lehenga', sku: 'SV-LH-003', cat: lehenga.id, catSlug: 'lehengas',
      price: 65000, mrp: 89500, fabric: 'Tissue & Raw Silk', work: 'Golden Zari Weave', occasion: 'Reception / Cocktail',
      desc: 'Luminous ivory tissue lehenga woven with real gold zari. Minimal, architectural and endlessly elegant — for the bride who wants light to be her embroidery. Comes with a structured blouse and organza dupatta.',
      images: [img('lehengas', 5), img('lehengas', 6)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Ivory'], stock: 6, featured: true, isNew: false, rating: 4.9, reviewCount: 1, sold: 9 },
    { name: 'Rajwadi Maroon Velvet Lehenga', slug: 'rajwadi-maroon-velvet-lehenga', sku: 'SV-LH-004', cat: lehenga.id, catSlug: 'lehengas',
      price: 78000, mrp: 108000, fabric: 'Silk Velvet', work: 'Dabka & Zardozi', occasion: 'Wedding',
      desc: 'Deep maroon velvet adorned with antique dabka work in gold. A winter-wedding masterpiece with a full-sleeve embroidered blouse and a net dupatta with hand-finished scallop border.',
      images: [img('lehengas', 7), img('lehengas', 8), img('lehengas', 9)], sizes: ['S', 'M', 'L', 'XL'], colors: ['Maroon'], stock: 5, featured: false, isNew: true, rating: 4.7, reviewCount: 1, sold: 7 },
    { name: 'Gulaab Blush Pink Lehenga', slug: 'gulaab-blush-pink-lehenga', sku: 'SV-LH-005', cat: lehenga.id, catSlug: 'lehengas',
      price: 58000, mrp: 79500, fabric: 'Raw Silk', work: 'Gota Patti & Resham', occasion: 'Mehendi / Haldi',
      desc: 'Soft blush pink raw silk with playful gota patti flowers. Light, breathable and made for daytime ceremonies — pair with pearl jewellery for a fresh, radiant look.',
      images: [img('pastel', 5), img('pastel', 6), img('pastel', 7)], sizes: ['XS', 'S', 'M', 'L'], colors: ['Blush Pink'], stock: 10, featured: false, isNew: false, rating: 4.5, reviewCount: 0, sold: 14 },
    { name: 'Sitara Rose Gold Lehenga', slug: 'sitara-rose-gold-lehenga', sku: 'SV-LH-006', cat: lehenga.id, catSlug: 'lehengas',
      price: 82000, mrp: 112000, fabric: 'Net & Sequin Base', work: 'Hand Sequin Embroidery', occasion: 'Sangeet',
      desc: 'A thousand hand-sewn sequins mimic starlight on rose gold net. The fishtail cut flatters every frame, while the sheer dupatta adds drama as you walk. A Sri Vrinda atelier favourite for the sangeet night.',
      images: [img('lehengas', 10), img('lehengas', 11), img('lehengas', 12)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Rose Gold'], stock: 7, featured: true, isNew: false, rating: 4.9, reviewCount: 2, sold: 12 },
    // SAREES
    { name: 'Kanjivaram Rani Silk Saree', slug: 'kanjivaram-rani-silk-saree', sku: 'SV-SR-001', cat: saree.id, catSlug: 'sarees',
      price: 42000, mrp: 56000, fabric: 'Pure Kanjivaram Silk', work: 'Temple Border Weave', occasion: 'Wedding',
      desc: 'Handwoven in Kanchipuram, this rani pink silk saree carries a temple border with real zari. Includes an unstitched blouse piece with matching border. A timeless heirloom for the wedding morning.',
      images: [img('sarees', 0), img('sarees', 1)], sizes: ['Free Size'], colors: ['Rani Pink'], stock: 15, featured: true, isNew: true, rating: 5, reviewCount: 1, sold: 22 },
    { name: 'Banarasi Zari Bridal Saree', slug: 'banarasi-zari-bridal-saree', sku: 'SV-SR-002', cat: saree.id, catSlug: 'sarees',
      price: 38500, mrp: 52000, fabric: 'Banarasi Silk', work: 'Brocade Zari Weave', occasion: 'Wedding / Reception',
      desc: 'Classic red Banarasi with dense brocade jaal woven in silver and gold zari. Falls beautifully into perfect pleats — the definitive Indian bridal drape, from the looms of Varanasi.',
      images: [img('sarees', 2), img('sarees', 3), img('sarees', 4)], sizes: ['Free Size'], colors: ['Classic Red'], stock: 12, featured: false, isNew: false, rating: 4.8, reviewCount: 1, sold: 17 },
    { name: 'Ruby Bridal Silk Saree', slug: 'ruby-bridal-silk-saree', sku: 'SV-SR-003', cat: saree.id, catSlug: 'sarees',
      price: 45000, mrp: 61000, fabric: 'Soft Silk', work: 'Zari Border with Motifs', occasion: 'Wedding',
      desc: 'A rich ruby soft silk with contrast gold zari motifs and a grand pallu. Drapes like a dream and photographs like a painting — made for the bride who carries tradition with ease.',
      images: [img('sarees', 6), img('sarees', 7)], sizes: ['Free Size'], colors: ['Ruby Red'], stock: 9, featured: false, isNew: true, rating: 4.7, reviewCount: 0, sold: 8 },
    { name: 'Blush Organza Saree', slug: 'blush-organza-saree', sku: 'SV-SR-004', cat: saree.id, catSlug: 'sarees',
      price: 28500, mrp: 39500, fabric: 'Pure Organza', work: 'Thread & Pearl Embroidery', occasion: 'Mehendi / Reception',
      desc: 'Weightless blush organza scattered with pearls and hand-threaded florals. The modern bride\u2019s favourite — effortless, airy and endlessly photogenic. Comes with an embroidered blouse piece.',
      images: [img('sarees-modern', 0), img('sarees-modern', 1)], sizes: ['Free Size'], colors: ['Blush'], stock: 14, featured: true, isNew: true, rating: 4.6, reviewCount: 1, sold: 15 },
    { name: 'Ivory Pearl Tissue Saree', slug: 'ivory-pearl-tissue-saree', sku: 'SV-SR-005', cat: saree.id, catSlug: 'sarees',
      price: 31000, mrp: 42500, fabric: 'Tissue Silk', work: 'Pearl & Zari Work', occasion: 'Reception / Cocktail',
      desc: 'Glimmering ivory tissue with a border of hand-set pearls. Under evening light this saree is pure moonlight — minimal jewellery, maximal impact.',
      images: [img('sarees-modern', 4), img('sarees-modern', 7)], sizes: ['Free Size'], colors: ['Ivory'], stock: 8, featured: false, isNew: false, rating: 4.8, reviewCount: 0, sold: 6 },
    // SUITS & SHARARAS
    { name: 'Anarkali Zardozi Suit', slug: 'anarkali-zardozi-suit', sku: 'SV-ST-001', cat: suit.id, catSlug: 'suits-shararas',
      price: 26500, mrp: 36500, fabric: 'Georgette', work: 'Zardozi Handwork', occasion: 'Sangeet',
      desc: 'A floor-sweeping Anarkali in fluid georgette with zardozi blooms across the yoke. Twirl-ready pleats, a scalloped dupatta and unmatched comfort through a long night of celebration.',
      images: [img('suits', 0), img('suits', 1)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Emerald Green'], stock: 11, featured: true, isNew: false, rating: 4.8, reviewCount: 1, sold: 19 },
    { name: 'Gharara Badla Sharara Set', slug: 'gharara-badla-sharara-set', sku: 'SV-ST-002', cat: suit.id, catSlug: 'suits-shararas',
      price: 32000, mrp: 44000, fabric: 'Silk & Net', work: 'Badla & Mirror Work', occasion: 'Mehendi',
      desc: 'A sharara that catches every flashbulb — badla and mirror work shimmer across the flounced pants, balanced with a short kurti and an airy dupatta. Made for the mehendi dance floor.',
      images: [img('suits', 2), img('suits', 3)], sizes: ['S', 'M', 'L', 'XL'], colors: ['Powder Blue'], stock: 7, featured: false, isNew: true, rating: 4.6, reviewCount: 0, sold: 9 },
    { name: 'Chikankari Angraya Suit', slug: 'chikankari-angraya-suit', sku: 'SV-ST-003', cat: suit.id, catSlug: 'suits-shararas',
      price: 18500, mrp: 26000, fabric: 'Mulmul Cotton', work: 'Lucknowi Chikankari', occasion: 'Haldi / Day Functions',
      desc: 'Hand-embroidered chikankari on whisper-soft mulmul. The angraya silhouette with gathers at the back moves like poetry — heirloom craft for sunlit ceremonies.',
      images: [img('suits', 4), img('suits', 5)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Ivory White'], stock: 16, featured: false, isNew: false, rating: 4.7, reviewCount: 1, sold: 25 },
    { name: 'Velvet Bridal Suit Set', slug: 'velvet-bridal-suit-set', sku: 'SV-ST-004', cat: suit.id, catSlug: 'suits-shararas',
      price: 29500, mrp: 41000, fabric: 'Silk Velvet', work: 'Resham & Zari', occasion: 'Wedding',
      desc: 'Wine-hued velvet suit with resham and zari borders, finished with a silk organza dupatta. Rich without weight — a winter wedding essential that layers beautifully.',
      images: [img('suits', 6), img('suits', 7)], sizes: ['S', 'M', 'L', 'XL'], colors: ['Wine'], stock: 6, featured: false, isNew: false, rating: 4.9, reviewCount: 1, sold: 5 },
    { name: 'Mirror Work Sharara Set', slug: 'mirror-work-sharara-set', sku: 'SV-ST-005', cat: suit.id, catSlug: 'suits-shararas',
      price: 22500, mrp: 31000, fabric: 'Georgette & Net', work: 'Mirror & Thread Work', occasion: 'Mehendi / Sangeet',
      desc: 'Rajasthani mirror work sparkles across this georgette sharara set. Light on the body, heavy on impact — finished with tassel latkans on the dupatta.',
      images: [img('suits', 8), img('suits', 9), img('suits', 10)], sizes: ['XS', 'S', 'M', 'L'], colors: ['Peach'], stock: 12, featured: true, isNew: true, rating: 4.5, reviewCount: 0, sold: 13 },
    // INDO WESTERN
    { name: 'Drape Silk Saree Gown', slug: 'drape-silk-saree-gown', sku: 'SV-IW-001', cat: indowestern.id, catSlug: 'indo-western',
      price: 34000, mrp: 46500, fabric: 'Crepe Silk', work: 'Hand Pleated Drape', occasion: 'Cocktail / Reception',
      desc: 'The saree reimagined — pre-pleated crepe silk flows into a floor-length gown with a pallu that drapes over one shoulder. No pleating skills required, all drama included.',
      images: [img('indowestern', 0), img('indowestern', 1)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Champagne Gold'], stock: 9, featured: true, isNew: true, rating: 4.9, reviewCount: 2, sold: 14 },
    { name: 'Cape Indo-Western Lehenga Set', slug: 'cape-indo-western-lehenga-set', sku: 'SV-IW-002', cat: indowestern.id, catSlug: 'indo-western',
      price: 46000, mrp: 63000, fabric: 'Net & Raw Silk', work: 'Sequin & Stone Work', occasion: 'Reception',
      desc: 'A contemporary lehenga set with a detachable hand-embellished cape instead of a dupatta. Architectural lines, shimmering net and a silhouette straight off the runway.',
      images: [img('indowestern', 2), img('indowestern', 3)], sizes: ['XS', 'S', 'M', 'L'], colors: ['Pearl Grey'], stock: 5, featured: true, isNew: true, rating: 5, reviewCount: 1, sold: 6 },
    { name: 'Fusion Jumpsuit Set', slug: 'fusion-jumpsuit-set', sku: 'SV-IW-003', cat: indowestern.id, catSlug: 'indo-western',
      price: 38000, mrp: 52000, fabric: 'Satin & Net', work: 'Crystal Handwork', occasion: 'Cocktail',
      desc: 'Tailored satin jumpsuit with crystal-dusted bodice and detachable organza trail. For the bride who swaps the lehenga for something sharper at the after-party.',
      images: [img('indowestern', 4), img('indowestern', 5)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Silver Grey'], stock: 7, featured: false, isNew: true, rating: 4.6, reviewCount: 0, sold: 8 },
    { name: 'Jacket Pre-Draped Saree Set', slug: 'jacket-pre-draped-saree-set', sku: 'SV-IW-004', cat: indowestern.id, catSlug: 'indo-western',
      price: 39000, mrp: 53500, fabric: 'Georgette', work: 'Hand Embroidered Jacket', occasion: 'Sangeet / Reception',
      desc: 'Pre-draped georgette saree paired with an embroidered long-line jacket. Modern, breezy and impossibly elegant — the future of festive dressing.',
      images: [img('indowestern', 6), img('indowestern', 7)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Sage Green'], stock: 8, featured: false, isNew: false, rating: 4.7, reviewCount: 0, sold: 7 },
    { name: 'Asymmetric Hem Fusion Set', slug: 'asymmetric-hem-fusion-set', sku: 'SV-IW-005', cat: indowestern.id, catSlug: 'indo-western',
      price: 27500, mrp: 38000, fabric: 'Crepe & Organza', work: 'Resham Thread Work', occasion: 'Mehendi / Engagement',
      desc: 'An asymmetric kurta with organza palazzo and belt — sculpture in fabric. Soft tones, sharp cut, and comfort that lasts from haldi to afterparty.',
      images: [img('indowestern', 8)], sizes: ['XS', 'S', 'M', 'L'], colors: ['Powder Pink'], stock: 10, featured: false, isNew: false, rating: 4.4, reviewCount: 0, sold: 11 },
    // GOWNS
    { name: 'Champagne Sequin Gown', slug: 'champagne-sequin-gown', sku: 'SV-GW-001', cat: gown.id, catSlug: 'gowns',
      price: 52000, mrp: 71000, fabric: 'Net with Sequin Base', work: 'Hand Sequin Embroidery', occasion: 'Reception',
      desc: 'Liquid champagne sequins on a corseted net gown — light bends as you move. Built-in boning, concealed zip and a sweeping train that photographs like a dream.',
      images: [img('gowns', 1), img('gowns', 4), img('gowns', 8)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Champagne'], stock: 6, featured: true, isNew: true, rating: 4.9, reviewCount: 1, sold: 9 },
    { name: 'Blush Ball Bridal Gown', slug: 'blush-ball-bridal-gown', sku: 'SV-GW-002', cat: gown.id, catSlug: 'gowns',
      price: 57000, mrp: 78000, fabric: 'Tulle & Satin', work: 'Beaded Bodice', occasion: 'Reception / Wedding',
      desc: 'A fairytale blush ball gown with a beaded sweetheart bodice and cascading tulle skirt. Made for the grand entrance — and every photograph after it.',
      images: [img('gowns', 7), img('gowns', 9)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Blush Pink'], stock: 4, featured: true, isNew: false, rating: 5, reviewCount: 1, sold: 5 },
    { name: 'Onyx Evening Gown', slug: 'onyx-evening-gown', sku: 'SV-GW-003', cat: gown.id, catSlug: 'gowns',
      price: 44000, mrp: 59000, fabric: 'Crepe', work: 'Crystal Accents', occasion: 'Cocktail',
      desc: 'Black-tie, reimagined. A fluid onyx crepe gown with crystal-accented shoulders and a back that leaves the room speechless. Minimal, masterful, yours.',
      images: [img('gowns', 0), img('gowns', 5)], sizes: ['XS', 'S', 'M', 'L', 'XL'], colors: ['Onyx Black'], stock: 8, featured: false, isNew: true, rating: 4.8, reviewCount: 0, sold: 10 },
    { name: 'Doll Pink Gown', slug: 'doll-pink-gown', sku: 'SV-GW-004', cat: gown.id, catSlug: 'gowns',
      price: 36000, mrp: 49000, fabric: 'Satin', work: 'Hand Beading', occasion: 'Engagement / Cocktail',
      desc: 'A doll-pink satin gown with hand-beaded straps and a softly draped silhouette. Sweet, luminous and endlessly wearable — engagement season\u2019s quiet superstar.',
      images: [img('gowns', 2), img('gowns', 6), img('gowns', 10)], sizes: ['XS', 'S', 'M', 'L'], colors: ['Doll Pink'], stock: 9, featured: false, isNew: false, rating: 4.5, reviewCount: 0, sold: 12 },
    // ACCESSORIES
    { name: 'Kundan Maang Tikka', slug: 'kundan-maang-tikka', sku: 'SV-AC-001', cat: accessory.id, catSlug: 'accessories',
      price: 4500, mrp: 6200, fabric: 'Gold Plated Brass', work: 'Kundan & Pearl Setting', occasion: 'Wedding',
      desc: 'A statement kundan maang tikka with freshwater pearl fringe. Hand-set in Jaipur, finished with a comfortable adjustable chain — the crown of the bridal look.',
      images: [img('accessories', 0), img('accessories', 1)], sizes: ['Free Size'], colors: ['Antique Gold'], stock: 25, featured: true, isNew: false, rating: 4.8, reviewCount: 1, sold: 40 },
    { name: 'Bridal Choker Jewellery Set', slug: 'bridal-choker-jewellery-set', sku: 'SV-AC-002', cat: accessory.id, catSlug: 'accessories',
      price: 18900, mrp: 26000, fabric: 'Gold Plated Brass', work: 'Polki & Kundan', occasion: 'Wedding',
      desc: 'A regal choker set with matching jhumkas — polki stones set in antique gold with ruby drops. The set that completes a deep-neck blouse.',
      images: [img('accessories', 2), img('accessories', 6)], sizes: ['Free Size'], colors: ['Antique Gold'], stock: 14, featured: true, isNew: true, rating: 4.9, reviewCount: 1, sold: 16 },
    { name: 'Zardozi Potli Bag', slug: 'zardozi-potli-bag', sku: 'SV-AC-003', cat: accessory.id, catSlug: 'accessories',
      price: 3500, mrp: 4900, fabric: 'Raw Silk', work: 'Zardozi Handwork', occasion: 'All Functions',
      desc: 'A plush raw-silk potli with zardozi vines, tasselled drawstrings and a sling chain. Carries your essentials — and a little extra drama.',
      images: [img('accessories', 3), img('accessories', 8)], sizes: ['Free Size'], colors: ['Rani Pink'], stock: 30, featured: false, isNew: false, rating: 4.6, reviewCount: 0, sold: 28 },
    { name: 'Bridal Kada Bangles Set', slug: 'bridal-kada-bangles-set', sku: 'SV-AC-004', cat: accessory.id, catSlug: 'accessories',
      price: 5200, mrp: 7200, fabric: 'Gold Plated Brass', work: 'Meenakari Enamel', occasion: 'Wedding',
      desc: 'A set of meenakari kadas paired with fourteen stackable chooda-style bangles. Tradition on the wrist, sparkle in every gesture.',
      images: [img('accessories', 4), img('accessories', 7)], sizes: ['Free Size'], colors: ['Red & Gold'], stock: 20, featured: false, isNew: false, rating: 4.7, reviewCount: 0, sold: 22 },
    { name: 'Chandbali Jhumka Earrings', slug: 'chandbali-jhumka-earrings', sku: 'SV-AC-005', cat: accessory.id, catSlug: 'accessories',
      price: 6800, mrp: 9400, fabric: 'Silver with Gold Plating', work: 'Chandbali Crescent Work', occasion: 'Sangeet / Reception',
      desc: 'Moon-shaped chandbalis with pearl drops and jhumka fringes. Light enough to dance in, luminous enough to be noticed from the last row.',
      images: [img('accessories', 5), img('accessories', 10)], sizes: ['Free Size'], colors: ['Silver Gold'], stock: 18, featured: false, isNew: true, rating: 4.8, reviewCount: 0, sold: 19 },
  ]

  const created: Record<string, { id: string; price: number; name: string; slug: string; images: string[] }> = {}
  for (const p of products) {
    const product = await db.product.create({
      data: {
        name: p.name, slug: p.slug, sku: p.sku, description: p.desc,
        fabric: p.fabric, work: p.work, occasion: p.occasion,
        price: p.price, mrp: p.mrp, categoryId: p.cat,
        images: JSON.stringify(p.images.filter(Boolean)),
        sizes: JSON.stringify(p.sizes), colors: JSON.stringify(p.colors),
        stock: p.stock, isFeatured: p.featured, isNewArrival: p.isNew,
        rating: p.rating, reviewCount: p.reviewCount, sold: p.sold,
      },
    })
    created[p.slug] = { id: product.id, price: p.price, name: p.name, slug: p.slug, images: p.images.filter(Boolean) }
  }

  // ---------- REVIEWS ----------
  const rev = (slug: string, name: string, rating: number, title: string, comment: string, status = 'APPROVED', days = 5) =>
    db.review.create({
      data: {
        productId: created[slug].id, userId: customer.id, name, rating, title, comment, status,
        createdAt: new Date(Date.now() - days * 864e5),
      },
    })
  await rev('raajkumari-crimson-bridal-lehenga', 'Ishika Verma', 5, 'Beyond beautiful', 'Wore this for my wedding — every guest asked where it was from. The zardozi is even richer in person. Stitching is flawless and it was comfortable all day!')
  await rev('raajkumari-crimson-bridal-lehenga', 'Ananya Rao', 5, 'Heirloom quality', 'Bought for my sister. The finish is at couture level and it arrived beautifully packed.')
  await rev('mehr-pastel-rose-lehenga', 'Ananya Rao', 5, 'Perfect for sangeet', 'So light! I danced all night without adjusting it once. The pastel shade is gorgeous in photos.')
  await rev('sitara-rose-gold-lehenga', 'Ishika Verma', 5, 'Sparkles like a dream', 'The sequin work is dense and even. Fit advice from the team was spot on.')
  await rev('kanjivaram-rani-silk-saree', 'Ananya Rao', 5, 'Authentic Kanjivaram', 'Pure silk, gorgeous border, and it pleats beautifully. Highly recommended.')
  await rev('noor-ivory-zari-lehenga', 'Ishika Verma', 4, 'Elegant & minimal', 'Exactly the ivory look I wanted for the reception. Slight wait for custom size but worth it.')
  await rev('anarkali-zardozi-suit', 'Ananya Rao', 5, 'Twirl approved', 'The flare is massive and the fabric falls so well. Zardozi yoke is stunning.')
  await rev('drape-silk-saree-gown', 'Ishika Verma', 5, 'Modern magic', 'Got so many compliments at the reception. No pleating, all drama!')
  await rev('cape-indo-western-lehenga-set', 'Ananya Rao', 5, 'Runway at my reception', 'The detachable cape is genius. Two looks in one outfit.')
  await rev('blush-organza-saree', 'Ishika Verma', 5, 'Airy and photogenic', 'Perfect mehendi saree. Light as air with lovely pearl detailing.')
  await rev('champagne-sequin-gown', 'Ananya Rao', 5, 'Liquid gold', 'The corset fit is amazing and it photographs beautifully under evening light.')
  await rev('chikankari-angraya-suit', 'Ishika Verma', 5, 'Craft at its finest', 'The chikankari is hand-done and you can tell. Perfect for haldi morning.')
  await rev('bridal-choker-jewellery-set', 'Ananya Rao', 5, 'Regal', 'Wore with my velvet suit — looked straight out of a palace portrait.')
  await db.review.create({
    data: {
      productId: created['gulaab-blush-pink-lehenga'].id, userId: customer.id,
      name: 'Ishika Verma', rating: 4, title: 'Lovely daytime lehenga', comment: 'Great for haldi — light fabric, pretty gota work. Slightly lighter pink than on screen.', status: 'PENDING',
    },
  })

  // ---------- COUPONS ----------
  await db.coupon.create({ data: { code: 'WELCOME10', type: 'PERCENT', value: 10, minAmount: 4999, maxDiscount: 15000, active: true } })
  await db.coupon.create({ data: { code: 'SVR5000', type: 'FLAT', value: 5000, minAmount: 39999, active: true } })
  await db.coupon.create({ data: { code: 'BRIDAL20', type: 'PERCENT', value: 20, minAmount: 99999, maxDiscount: 50000, usageLimit: 50, active: true } })

  // ---------- ORDERS (demo history) ----------
  const mkOrder = async (
    n: number, slug: string, size: string | null, qty: number, status: string, payMethod: string, payStatus: string,
    daysAgo: number, couponCode?: string, user = customer.id, extra?: { slug: string; qty: number; size: string | null },
  ) => {
    const p = created[slug]
    const p2 = extra ? created[extra.slug] : null
    const subtotal = p.price * qty + (p2 ? p2.price * (extra!.qty) : 0)
    const discount = couponCode ? (couponCode === 'SVR5000' ? 5000 : Math.min(Math.round(subtotal * 0.1), 15000)) : 0
    const shippingFee = subtotal - discount >= 999 ? 0 : 149
    const total = subtotal - discount + shippingFee
    const order = await db.order.create({
      data: {
        orderNumber: 'SRV-' + (100001 + n), userId: user, customerName: n % 2 ? 'Ishika Verma' : 'Ananya Rao',
        email: n % 2 ? 'ishika@demo.com' : 'ananya@demo.com', phone: n % 2 ? '+91 98100 12345' : '+91 98200 54321',
        shippingAddress: JSON.stringify({
          fullName: n % 2 ? 'Ishika Verma' : 'Ananya Rao', phone: n % 2 ? '+91 98100 12345' : '+91 98200 54321',
          line1: '12, Rose Villa, Greater Kailash II', line2: '', city: 'New Delhi', state: 'Delhi', pincode: '110048',
        }),
        paymentMethod: payMethod, paymentStatus: payStatus, status, subtotal, discount, shippingFee, total,
        couponCode: couponCode ?? null,
        razorpayOrderId: payStatus === 'PAID' ? 'order_demo' + n : null,
        razorpayPaymentId: payStatus === 'PAID' ? 'pay_demo' + n : null,
        createdAt: new Date(Date.now() - daysAgo * 864e5),
      },
    })
    await db.orderItem.create({
      data: {
        orderId: order.id, productId: p.id, name: p.name, slug: p.slug,
        image: p.images[0], size, price: p.price, qty,
      },
    })
    if (p2 && extra) {
      await db.orderItem.create({
        data: {
          orderId: order.id, productId: p2.id, name: p2.name, slug: p2.slug,
          image: p2.images[0], size: extra.size, price: p2.price, qty: extra.qty,
        },
      })
    }
    const flow: [string, string | null, number][] = [
      ['PENDING', 'Order placed', daysAgo],
      ['CONFIRMED', payStatus === 'PAID' ? 'Payment received' : 'COD confirmed', daysAgo - 0.2],
      ['PROCESSING', 'Your outfit is being crafted & quality-checked', daysAgo - 2],
      ['SHIPPED', 'Shipped via Blue Dart — AWB 7742' + n, daysAgo - 4],
      ['DELIVERED', 'Delivered & signed for', daysAgo - 7],
    ]
    const upto = status === 'CANCELLED' ? 1 : flow.findIndex(f => f[0] === status)
    for (let i = 0; i <= upto; i++) {
      const [st, note, d] = flow[i]
      await db.orderEvent.create({
        data: { orderId: order.id, status: st, note, createdAt: new Date(Date.now() - Math.max(d, 0) * 864e5) },
      })
    }
    if (status === 'CANCELLED') {
      await db.orderEvent.create({
        data: { orderId: order.id, status: 'CANCELLED', note: 'Cancelled by customer before dispatch. Refund initiated.', createdAt: new Date(Date.now() - (daysAgo - 1) * 864e5) },
      })
    }
    return order
  }

  await mkOrder(1, 'raajkumari-crimson-bridal-lehenga', 'M', 1, 'DELIVERED', 'RAZORPAY', 'PAID', 30)
  await mkOrder(2, 'kanjivaram-rani-silk-saree', null, 1, 'SHIPPED', 'RAZORPAY', 'PAID', 12, 'WELCOME10', customer.id, { slug: 'kundan-maang-tikka', qty: 1, size: null })
  await mkOrder(3, 'mehr-pastel-rose-lehenga', 'S', 1, 'PROCESSING', 'COD', 'PENDING', 6, undefined, customer2.id)
  await mkOrder(4, 'champagne-sequin-gown', 'M', 1, 'CONFIRMED', 'RAZORPAY', 'PAID', 3, undefined, customer2.id)
  await mkOrder(5, 'anarkali-zardozi-suit', 'M', 1, 'PENDING', 'RAZORPAY', 'PENDING', 1)
  await mkOrder(6, 'drape-silk-saree-gown', 'L', 1, 'CANCELLED', 'RAZORPAY', 'REFUNDED', 9, undefined, customer2.id)
  await mkOrder(7, 'sitara-rose-gold-lehenga', 'M', 1, 'DELIVERED', 'RAZORPAY', 'PAID', 21, 'SVR5000', customer2.id)
  await mkOrder(8, 'blush-organza-saree', null, 2, 'SHIPPED', 'RAZORPAY', 'PAID', 5, undefined, customer.id)

  // wishlist for demo customer
  await db.wishlistItem.createMany({
    data: [
      { userId: customer.id, productId: created['sitara-rose-gold-lehenga'].id },
      { userId: customer.id, productId: created['champagne-sequin-gown'].id },
    ],
  })

  // ---------- SETTINGS ----------
  const settings: [string, string][] = [
    ['store_name', 'SriVrinda Fashion'],
    ['store_tagline', 'Premium Bridal Lehenga, Saree, Suit & Indo Western Wear'],
    ['support_email', 'info@srivrinda.com'],
    ['support_phone', '+91 8800243787'],
    ['whatsapp', '+91 8800243787'],
    ['address', 'First Floor, A 2/50, Lal Quarters Rd, Block A, Krishna Nagar, Delhi 110051'],
    ['free_shipping_above', '999'],
    ['flat_shipping', '149'],
    ['instagram', 'https://www.instagram.com/srivrindafashion/'],
    ['facebook', 'https://www.facebook.com/profile.php?id=61564906180041'],
    ['announcement', 'Serving Worldwide | Based in Noida (201301) & Delhi · Complimentary shipping on orders above ₹999'],
  ]
  for (const [k, v] of settings) await db.setting.create({ data: { key: k, value: v } })

  // activity log
  await db.activityLog.createMany({
    data: [
      { userId: superAdmin.id, userName: 'Sri Vrinda Admin', action: 'Seed', detail: 'Store initialised with ' + products.length + ' products' },
      { userId: uploadStaff.id, userName: 'Riya Sharma', action: 'Product Upload', detail: 'Uploaded "Mehr Pastel Rose Lehenga"' },
      { userId: orderStaff.id, userName: 'Kabir Mehta', action: 'Order Update', detail: 'SRV-100002 marked as SHIPPED' },
    ],
  })

  console.log('Seed complete:',
    '\n  users:', 5,
    '\n  categories:', 6,
    '\n  products:', products.length,
    '\n  orders: 8 | coupons: 3 | reviews: 14')
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
