import Link from 'next/link'
import { db } from '@/lib/db'
import { serializeProduct } from '@/lib/types'
import { HOME_IMAGES } from '@/lib/home-images'
import { ProductCard, StarRating } from '@/components/site/product-card'
import { ArrowRight, Scissors, Sparkles, Truck, RefreshCcw, Instagram } from 'lucide-react'

export const revalidate = 86400

const USPS = [
  { icon: Scissors, title: 'Hand-Embroidered', text: '400+ hours of karigari in every heirloom piece' },
  { icon: Sparkles, title: 'Bespoke Sizing', text: 'Every silhouette tailored to your exact measurements' },
  { icon: Truck, title: 'Free Shipping', text: 'Complimentary insured delivery above ₹999' },
  { icon: RefreshCcw, title: '7-Day Returns', text: 'Easy returns & size exchanges, no questions asked' },
]

const TESTIMONIALS = [
  { name: 'Ishika Verma', city: 'New Delhi', stars: 5, quote: 'My Raajkumari lehenga made me feel like royalty on my wedding day. The zardozi work was even more breathtaking in person — every guest asked where it was from.' },
  { name: 'Ananya Rao', city: 'Bengaluru', stars: 5, quote: 'From the video call styling session to the final drape, the Sri Vrinda team treated my wedding wardrobe like their own. Flawless.' },
  { name: 'Meher Kapoor', city: 'Jaipur', stars: 5, quote: 'Light as air, detailed as a painting. I danced the entire sangeet night in their pastel lehenga without a single adjustment.' },
]

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof db.product.findMany<{ include: { category: true } }>>> = []
  let newArrivals: typeof featured = []
  let categories: Awaited<ReturnType<typeof db.category.findMany<{ include: { _count: { select: { products: true } } } }>>> = []
  let topSelling: typeof featured = []

  try {
    ;[featured, newArrivals, categories, topSelling] = await Promise.all([
      db.product.findMany({ where: { isActive: true, isFeatured: true }, include: { category: true }, take: 8, orderBy: { rating: 'desc' } }),
      db.product.findMany({ where: { isActive: true, isNewArrival: true }, include: { category: true }, take: 8, orderBy: { createdAt: 'desc' } }),
      db.category.findMany({ where: { featured: true }, orderBy: { sortOrder: 'asc' }, include: { _count: { select: { products: { where: { isActive: true } } } } } }),
      db.product.findMany({ where: { isActive: true }, orderBy: { sold: 'desc' }, take: 4, include: { category: true } }),
    ])
  } catch (err) {
    console.error('HomePage DB error:', err)
  }

  const fp = featured.map(p => serializeProduct(p, p.category))
  const np = newArrivals.map(p => serializeProduct(p, p.category))

  return (
    <div className="bg-background">
      {/* ---------- HERO ---------- */}
      <section className="grid lg:grid-cols-2">
        <div className="relative flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20 lg:py-24 order-2 lg:order-1">
          <div className="absolute left-10 top-10 hidden lg:block hairline w-24 opacity-70" />
          <span className="text-xs uppercase tracking-luxe text-gold-dark">SRIVRINDA FASHION · ETHNIC &amp; BRIDAL COUTURE</span>
          <h1 className="mt-5 font-display text-4xl leading-[1.1] sm:text-5xl xl:text-6xl">
            Every occasion deserves{' '}
            <em className="gold-gradient-text not-italic">a little extraordinary.</em>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-7 text-muted-foreground">
            Discover exquisite bridal lehengas, elegant sarees and statement party wear — thoughtfully crafted to make every moment unforgettable.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link href="/shop" className="group inline-flex items-center gap-3 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold">
              Shop Collections <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/about" className="inline-flex items-center border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark">
              The Atelier Story
            </Link>
          </div>
          <div className="mt-12 flex items-center gap-8 text-xs text-muted-foreground">
            <div>
              <div className="font-display text-2xl text-ink">10,000+</div>
              <div className="uppercase tracking-[0.2em] mt-1">Brides Styled</div>
            </div>
            <div className="h-9 w-px bg-border" />
            <div>
              <div className="font-display text-2xl text-ink">400 hrs</div>
              <div className="uppercase tracking-[0.2em] mt-1">Per Ensemble</div>
            </div>
            <div className="h-9 w-px bg-border" />
            <div>
              <div className="font-display text-2xl text-ink">4.9 ★</div>
              <div className="uppercase tracking-[0.2em] mt-1">Bride Rating</div>
            </div>
          </div>
        </div>
        <div className="relative order-1 lg:order-2 min-h-[420px] lg:min-h-[720px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={HOME_IMAGES.heroMain} alt="Sri Vrinda bridal couture — a bride in hand-embroidered attire" className="absolute inset-0 h-full w-full object-cover object-[60%_15%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/30 via-transparent to-transparent" />
          <div className="absolute bottom-6 right-6 hidden sm:block bg-background/90 px-5 py-4 backdrop-blur">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HOME_IMAGES.heroSecondary} alt="Bridal jewellery" className="h-16 w-12 object-cover" />
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-gold-dark">Featured</div>
                <div className="font-display text-sm">{fp[0]?.name ?? 'Raajkumari Crimson Bridal Lehenga'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- USP strip ---------- */}
      <section className="border-y border-border/70 bg-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border/70">
          {USPS.map(u => (
            <div key={u.title} className="flex items-start gap-4 px-6 py-7">
              <u.icon className="mt-0.5 h-5 w-5 text-gold" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.2em]">{u.title}</div>
                <div className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{u.text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Shop by category ---------- */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center">
          <span className="text-xs uppercase tracking-luxe text-gold-dark">Find your silhouette</span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">Shop by Category</h2>
          <div className="mx-auto mt-5 hairline w-40" />
        </div>
        <div className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-10 sm:gap-x-10 sm:gap-y-12">
          {categories.map((c, idx) => (
            <Link
              key={c.slug}
              href={`/shop?category=${c.slug}`}
              className="group flex w-[42%] sm:w-[28%] lg:w-[21%] flex-col items-center text-center"
            >
              <div className="relative h-32 w-32 sm:h-40 sm:w-40 rounded-full p-1.5 ring-1 ring-gold/35 transition-all duration-300 group-hover:ring-gold group-hover:shadow-lg">
                <div className="h-full w-full overflow-hidden rounded-full bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image ?? HOME_IMAGES.lookbook[idx % 4]}
                    alt={c.name}
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
              </div>
              <div className="mt-4 font-display text-lg text-ink transition-colors group-hover:text-gold-dark">
                {c.name}
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                {(c as any)._count?.products ?? 0} ensembles
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/shop" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ink hover:text-gold-dark">
            View all collections <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ---------- Featured: The Bridal Edit ---------- */}
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <span className="text-xs uppercase tracking-luxe text-gold-dark">Curated by our master couturiers</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">The Bridal Edit</h2>
            <div className="mx-auto mt-5 hairline w-40" />
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {fp.slice(0, 8).map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="mt-14 text-center">
            <Link href="/shop?sort=rating" className="inline-flex items-center gap-3 border border-ink px-10 py-4 text-xs font-semibold uppercase tracking-[0.25em] hover:bg-ink hover:text-white transition-colors">
              View the full collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Brand story ---------- */}
      <section className="bg-ink py-20 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative">
            <div className="grid grid-cols-3 gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HOME_IMAGES.story2} alt="Atelier craft" className="col-span-2 aspect-[4/5] w-full object-cover" loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HOME_IMAGES.storyMain} alt="Bridal drape detail" className="aspect-[4/5] w-full object-cover mt-10" loading="lazy" />
            </div>
            <div className="absolute -left-3 top-1/2 hidden -translate-y-1/2 bg-gold px-6 py-4 lg:block">
              <div className="font-display text-3xl text-ink">25+</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-ink/80">Years of craft</div>
            </div>
          </div>
          <div className="lg:pl-6">
            <span className="text-xs uppercase tracking-luxe text-gold-soft">The Atelier</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-tight">Stitched with blessings,<br />finished with love.</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-8 text-white/70">
              What began as a single tailor&apos;s bench is now an atelier of forty master karigars. Every Sri Vrinda piece is hand-embroidered in our Delhi workshop — zardozi traced thread by thread, borders finished like heirlooms should be. We don&apos;t chase trends; we keep promises.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/10 pt-8 max-w-md">
              <div><div className="font-display text-2xl text-gold">10k+</div><div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/60">Brides</div></div>
              <div><div className="font-display text-2xl text-gold">160+</div><div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/60">Artisans</div></div>
              <div><div className="font-display text-2xl text-gold">4.9★</div><div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/60">Rated</div></div>
            </div>
            <Link href="/about" className="mt-9 inline-flex items-center gap-3 border border-gold/60 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft hover:bg-gold hover:text-ink transition-colors">
              Read our story <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- New arrivals ---------- */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="flex items-end justify-between gap-6">
          <div>
            <span className="text-xs uppercase tracking-luxe text-gold-dark">Just arrived at the atelier</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">New Arrivals</h2>
          </div>
          <Link href="/shop?sort=newest" className="hidden sm:inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] hover:text-gold-dark">
            See all new <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {np.slice(0, 4).map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* ---------- Bestsellers band ---------- */}
      <section className="border-y border-border/70 bg-ivory py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <h2 className="shrink-0 font-display text-2xl sm:text-3xl">Loved by brides</h2>
            <div className="hairline flex-1" />
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {topSelling.map(p => (
              <Link key={p.id} href={`/product/${p.slug}`} className="group flex items-center gap-4 border border-border/70 bg-card p-4 transition-colors hover:border-gold/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={JSON.parse(p.images || '[]')[0]} alt={p.name} className="h-20 w-16 object-cover" loading="lazy" />
                <div className="min-w-0">
                  <div className="truncate font-display text-sm group-hover:text-gold-dark">{p.name}</div>
                  <StarRating rating={p.rating} size={12} className="mt-1" />
                  <div className="mt-1 text-xs text-muted-foreground">{p.sold}+ brides chose this</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Testimonials ---------- */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="text-center">
          <span className="text-xs uppercase tracking-luxe text-gold-dark">From our brides</span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">Stories we treasure</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map(t => (
            <figure key={t.name} className="relative border border-border/70 bg-card p-8">
              <span className="font-display absolute right-6 top-4 text-6xl text-gold/25 select-none">”</span>
              <StarRating rating={t.stars} />
              <blockquote className="mt-4 text-[14px] leading-7 text-muted-foreground">{t.quote}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-display text-sm text-gold-dark">{t.name[0]}</span>
                <div>
                  <div className="text-sm font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.city} · Verified bride</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---------- Lookbook strip ---------- */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">@srivrindafashion</h2>
            <a href="https://www.instagram.com/srivrindafashion/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ink hover:text-gold-dark">
              <Instagram className="h-4 w-4" /> Follow the atelier
            </a>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HOME_IMAGES.lookbook.map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={u} alt="Sri Vrinda lookbook" className="aspect-square w-full cursor-pointer object-cover transition-transform duration-500 hover:scale-[1.03]" loading="lazy" />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
