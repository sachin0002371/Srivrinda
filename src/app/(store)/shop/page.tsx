import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { db } from '@/lib/db'
import { buildProductOrderBy, buildProductWhere, serializeProduct } from '@/lib/types'
import { SIZES } from '@/lib/constants'
import { ProductCard } from '@/components/site/product-card'
import { ShopFilters, SortSelect, type ShopCategory } from '@/components/site/shop-filters'

export const dynamic = 'force-dynamic'

const PER_PAGE = 12
const VALID_SORTS = new Set(['newest', 'best-selling', 'price-asc', 'price-desc', 'rating'])

const one = (v: string | string[] | undefined): string | undefined => {
  const s = Array.isArray(v) ? v[0] : v
  return s && s.trim() ? s : undefined
}

const num = (v: string | undefined): number | undefined => {
  if (v == null) return undefined
  const n = parseInt(v, 10)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams

  const category = one(sp.category)
  const search = one(sp.search)
  const rawSort = one(sp.sort)
  const sort = rawSort && VALID_SORTS.has(rawSort) ? rawSort : 'newest'
  const min = num(one(sp.min))
  const max = num(one(sp.max))
  const rawSize = one(sp.size)
  const size = rawSize && (SIZES as readonly string[]).includes(rawSize) ? rawSize : undefined
  const page = Math.max(1, parseInt(one(sp.page) ?? '1', 10) || 1)

  const where = buildProductWhere({ category, search, min, max, size })

  let products: Awaited<ReturnType<typeof db.product.findMany<{ include: { category: true } }>>> = []
  let total = 0
  let categories: { id: string; name: string; slug: string; _count: { products: number } }[] = []
  let currentCategory: Awaited<ReturnType<typeof db.category.findUnique>> = null

  try {
    ;[products, total, categories, currentCategory] = await Promise.all([
      db.product.findMany({
        where,
        orderBy: buildProductOrderBy(sort),
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
        include: { category: true },
      }),
      db.product.count({ where }),
      db.category.findMany({
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { products: { where: { isActive: true } } } },
        },
      }),
      category
        ? db.category.findUnique({ where: { slug: category } })
        : Promise.resolve(null),
    ])
  } catch (err) {
    console.error('ShopPage DB error:', err)
  }

  const items = products.map((p) => serializeProduct(p, p.category))
  const filterCategories: ShopCategory[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    productCount: c._count.products,
  }))

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE))

  const heading = category
    ? currentCategory?.name ?? 'Shop'
    : search
      ? `Search: “${search}”`
      : 'All Collections'

  const pageUrl = (p: number) => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (search) params.set('search', search)
    if (sort !== 'newest') params.set('sort', sort)
    if (min != null) params.set('min', String(min))
    if (max != null) params.set('max', String(max))
    if (size) params.set('size', size)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/shop?${qs}` : '/shop'
  }

  // out-of-range pages (e.g. stale filters) fall back to the last valid page
  if (page > totalPages) redirect(pageUrl(totalPages))

  const from = total === 0 ? 0 : (page - 1) * PER_PAGE + 1
  const to = Math.min(page * PER_PAGE, total)

  // page number window (max 5), centred on the current page
  const windowStart = Math.max(1, Math.min(page - 2, totalPages - 4))
  const windowEnd = Math.min(totalPages, windowStart + 4)
  const pageNumbers: number[] = []
  for (let p = windowStart; p <= windowEnd; p++) pageNumbers.push(p)

  return (
    <div>
      {/* ---------- Top band ---------- */}
      <div className="border-b border-border/70">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-gold-dark">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/shop" className="transition-colors hover:text-gold-dark">Shop</Link>
            {currentCategory && (
              <>
                <span aria-hidden="true">/</span>
                <span className="text-foreground">{currentCategory.name}</span>
              </>
            )}
          </nav>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-display text-3xl sm:text-4xl">{heading}</h1>
            <p className="pb-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              {total === 1 ? '1 piece' : `${total} pieces`}
            </p>
          </div>
        </div>
      </div>

      {/* ---------- Content ---------- */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          <ShopFilters categories={filterCategories} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {total > 0 ? `Showing ${from}–${to} of ${total}` : 'No results'}
              </span>
              <SortSelect />
            </div>

            {items.length > 0 ? (
              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center sm:py-28">
                <h2 className="font-display text-2xl sm:text-3xl">Nothing found here yet</h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                  Try clearing your filters or exploring the full collection — new heirlooms
                  arrive at the atelier every week.
                </p>
                <Link
                  href="/shop"
                  className="mt-8 inline-flex items-center border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
                >
                  Reset filters
                </Link>
              </div>
            )}

            {/* ---------- Pagination ---------- */}
            {totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-14 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {page > 1 ? (
                  <Link
                    href={pageUrl(page - 1)}
                    aria-label="Previous page"
                    className="flex h-11 items-center gap-1.5 border border-ink/25 px-4 text-[11px] uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold-dark"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Prev</span>
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="flex h-11 items-center gap-1.5 border border-ink/10 px-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground/50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Prev</span>
                  </span>
                )}

                {pageNumbers.map((p) =>
                  p === page ? (
                    <span
                      key={p}
                      aria-current="page"
                      className="flex h-11 w-11 items-center justify-center bg-ink text-xs font-semibold text-white"
                    >
                      {p}
                    </span>
                  ) : (
                    <Link
                      key={p}
                      href={pageUrl(p)}
                      className="flex h-11 w-11 items-center justify-center border border-ink/25 text-xs transition-colors hover:border-gold hover:text-gold-dark"
                    >
                      {p}
                    </Link>
                  ),
                )}

                {page < totalPages ? (
                  <Link
                    href={pageUrl(page + 1)}
                    aria-label="Next page"
                    className="flex h-11 items-center gap-1.5 border border-ink/25 px-4 text-[11px] uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold-dark"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="flex h-11 items-center gap-1.5 border border-ink/10 px-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground/50"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
