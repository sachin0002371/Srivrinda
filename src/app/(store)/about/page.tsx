import Link from 'next/link'
import { ArrowRight, Scissors, Sparkles, Hand, HeartHandshake } from 'lucide-react'
import { HOME_IMAGES } from '@/lib/home-images'

export const metadata = { title: 'About SriVrinda Fashion' }

const VALUES = [
  { icon: Scissors, title: 'Karigari First', text: 'Zardozi, gota, resham — every technique is hand-executed by artisans whose families have crafted for generations.' },
  { icon: Hand, title: 'Free Delivery & Bespoke Fit', text: 'Complimentary delivery and personalised sizing support so every lehenga, saree, gown or suit fits like it was made for you.' },
  { icon: Sparkles, title: 'Hassle-Free Shipping', text: 'Serving brides and families worldwide from Noida (201301) and our Krishna Nagar, Delhi showroom with insured dispatch.' },
  { icon: HeartHandshake, title: 'Secure Payments & Guarantee', text: '100% secure checkout with trusted payment gateways and a commitment to quality in every stitch.' },
]

const TIMELINE = [
  { year: 'Heritage', text: 'Rooted in Indian bridal craftsmanship — celebrating hand-embroidered lehengas, sarees and timeless silhouettes.' },
  { year: 'Delhi', text: 'Our showroom at Lal Quarters Rd, Krishna Nagar, Delhi welcomes brides and families for bespoke fittings.' },
  { year: 'Noida', text: 'Operations and worldwide dispatch hub based in Noida (201301), delivering across India and globally.' },
  { year: 'Online', text: 'SriVrinda.com brings our curated Bridal, Lehenga, Sarees, Suits, Indowestern, Gown &amp; Women&apos;s Wear collections to your doorstep.' },
  { year: 'Today', text: 'Serving brides worldwide with personalised styling, custom tailoring and heirloom quality.' },
]

export default function AboutPage() {
  return (
    <div>
      {/* hero */}
      <section className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HOME_IMAGES.story4} alt="Sri Vrinda atelier craftsmanship" className="h-[420px] w-full object-cover" />
        <div className="absolute inset-0 bg-ink/55" />
        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-xl text-white">
              <span className="text-xs uppercase tracking-luxe text-gold-soft">SriVrinda Fashion · Serving Worldwide</span>
              <h1 className="mt-4 font-display text-4xl sm:text-5xl leading-tight">Stitched with blessings,<br />finished with love.</h1>
              <p className="mt-5 text-[15px] leading-8 text-white/80">
                Premium Bridal Lehenga, Saree, Suit, Gown &amp; Indo Western Wear — crafted with traditional karigari and delivered worldwide from Delhi &amp; Noida, India.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* values */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="text-center">
          <span className="text-xs uppercase tracking-luxe text-gold-dark">What we stand for</span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">The Four Promises</h2>
          <div className="mx-auto mt-5 hairline w-40" />
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(v => (
            <div key={v.title} className="border border-border/70 bg-card p-7">
              <span className="flex h-11 w-11 items-center justify-center bg-accent"><v.icon className="h-5 w-5 text-gold-dark" /></span>
              <h3 className="mt-5 font-display text-lg">{v.title}</h3>
              <p className="mt-2.5 text-[13px] leading-6 text-muted-foreground">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* story timeline */}
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr,1fr] items-center">
            <div className="relative order-2 lg:order-1">
              <div className="grid grid-cols-3 gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={HOME_IMAGES.story2} alt="Karigar at work" className="col-span-2 aspect-[3/4] w-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={HOME_IMAGES.story3} alt="Bridal embroidery detail" className="mt-10 aspect-[3/4] w-full object-cover" />
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <span className="text-xs uppercase tracking-luxe text-gold-dark">Our journey</span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">Twenty-five years of thread &amp; trust</h2>
              <ol className="mt-8 space-y-6">
                {TIMELINE.map(t => (
                  <li key={t.year} className="flex gap-5">
                    <span className="w-16 shrink-0 font-display text-lg text-gold-dark">{t.year}</span>
                    <p className="border-l border-gold/40 pl-5 text-sm leading-6 text-muted-foreground" dangerouslySetInnerHTML={{ __html: t.text }} />
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* founder note */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-black.png" alt="Sri Vrinda" className="mx-auto h-16 w-auto object-contain" />
        <blockquote className="mt-8 font-display text-xl italic leading-9 text-ink/90">
          &ldquo;A bride remembers how her outfit felt at 4 a.m. after the last dance — not how it photographed. We sew for that feeling.&rdquo;
        </blockquote>
        <p className="mt-6 text-xs uppercase tracking-[0.25em] text-muted-foreground">SriVrinda Fashion · Krishna Nagar, Delhi &amp; Noida</p>
      </section>

      {/* CTA */}
      <section className="bg-ink py-16 text-white text-center">
        <h2 className="font-display text-3xl sm:text-4xl">Ready to find your silhouette?</h2>
        <p className="mt-3 text-sm text-white/70">Explore the new bridal edit — handcrafted, bespoke-fitted, delivered insured to your doorstep.</p>
        <Link href="/shop" className="mt-8 inline-flex items-center gap-3 bg-gold px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:bg-gold-soft">
          Shop Collections <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  )
}
