import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { discountPercent, formatINR, serializeProduct } from '@/lib/types'
import { ProductCard, StarRating } from '@/components/site/product-card'
import { ProductGallery } from '@/components/site/product-gallery'
import { ProductActions } from '@/components/site/product-actions'
import { ReviewsSection, type ReviewItem } from '@/components/site/reviews-section'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

export const revalidate = 86400

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    select: { name: true, description: true },
  })
  if (!product) return { title: 'Product' }
  return {
    title: product.name,
    description: product.description.slice(0, 150),
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    include: { category: true },
  })
  if (!product) notFound()

  const [reviews, related] = await Promise.all([
    db.review.findMany({
      where: { productId: product.id, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    }),
    db.product.findMany({
      where: { categoryId: product.categoryId, isActive: true, id: { not: product.id } },
      take: 4,
      orderBy: [{ rating: 'desc' }, { sold: 'desc' }],
      include: { category: true },
    }),
  ])

  const dto = serializeProduct(product, product.category)
  const reviewItems: ReviewItem[] = reviews.map((r) => ({
    id: r.id,
    name: r.name,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
  }))
  const relatedItems = related.map((p) => serializeProduct(p, p.category))
  const off = discountPercent(dto.mrp, dto.price)

  return (
    <div>
      {/* ---------- Breadcrumb band ---------- */}
      <div className="border-b border-border/70">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-gold-dark">Home</Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="transition-colors hover:text-gold-dark"
            >
              {product.category.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* ---------- Product ---------- */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          <ProductGallery images={dto.images} />

          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-[0.2em] text-gold-dark">{dto.categoryName}</span>
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">{dto.name}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <StarRating rating={dto.rating} />
              <a
                href="#reviews"
                className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-gold-dark"
              >
                {dto.reviewCount} {dto.reviewCount === 1 ? 'review' : 'reviews'}
              </a>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="font-display text-2xl sm:text-3xl">{formatINR(dto.price)}</span>
              {dto.mrp > dto.price && (
                <>
                  <span className="text-sm text-muted-foreground line-through">{formatINR(dto.mrp)}</span>
                  <span className="bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
                    {off}% Off
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground line-clamp-4">
              {dto.description}
            </p>

            <ProductActions product={dto} />

            {(dto.fabric || dto.work || dto.occasion) && (
              <dl className="mt-10 grid grid-cols-3 divide-x divide-border/70 border border-border/70 text-center">
                <div className="px-3 py-4">
                  <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Fabric</dt>
                  <dd className="mt-1.5 text-sm font-medium">{dto.fabric ?? '—'}</dd>
                </div>
                <div className="px-3 py-4">
                  <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Work</dt>
                  <dd className="mt-1.5 text-sm font-medium">{dto.work ?? '—'}</dd>
                </div>
                <div className="px-3 py-4">
                  <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Occasion</dt>
                  <dd className="mt-1.5 text-sm font-medium">{dto.occasion ?? '—'}</dd>
                </div>
              </dl>
            )}

            <Accordion type="single" collapsible className="mt-10 border-t border-border/70">
              <AccordionItem value="description" className="border-border/70">
                <AccordionTrigger className="text-[11px] font-semibold uppercase tracking-[0.2em]">
                  Description
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-7 text-muted-foreground">
                  {dto.description}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="fabric-care" className="border-border/70">
                <AccordionTrigger className="text-[11px] font-semibold uppercase tracking-[0.2em]">
                  Fabric &amp; Care
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-7 text-muted-foreground">
                  Dry clean only · Store in muslin · Steam iron on reverse
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="shipping-returns" className="border-border/70">
                <AccordionTrigger className="text-[11px] font-semibold uppercase tracking-[0.2em]">
                  Shipping &amp; Returns
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-7 text-muted-foreground">
                  Dispatch in 5-7 days · Free insured shipping above ₹999 · 7-day returns
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>

        {/* ---------- Reviews ---------- */}
        <ReviewsSection productId={dto.id} productSlug={dto.slug} reviews={reviewItems} />

        {/* ---------- Related ---------- */}
        {relatedItems.length > 0 && (
          <section className="mt-16 lg:mt-24">
            <div className="flex items-center gap-8">
              <h2 className="font-display text-2xl sm:text-3xl">You may also love</h2>
              <div className="hidden hairline flex-1 sm:block" />
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {relatedItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
