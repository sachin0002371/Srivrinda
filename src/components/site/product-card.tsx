'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Heart, ShoppingBag, Loader2 } from 'lucide-react'
import { useCart, useSession } from '@/components/site/providers'
import { formatINR, discountPercent, type ProductDTO } from '@/lib/types'
import { toast } from '@/hooks/use-toast'

export function StarRating({ rating, size = 14, className = '' }: { rating: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(rating) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" className={i <= Math.round(rating) ? 'text-gold' : 'text-muted-foreground/40'}>
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}

export function ProductCard({ product, wishlisted = false }: { product: ProductDTO; wishlisted?: boolean }) {
  const router = useRouter()
  const { addItem, adding } = useCart()
  const { user } = useSession()
  const [saved, setSaved] = useState(wishlisted)
  const off = discountPercent(product.mrp, product.price)
  const busy = adding === product.id

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!user) {
      toast({ title: 'Please sign in', description: 'Sign in to save favourites to your wishlist.' })
      router.push('/login?next=' + encodeURIComponent(`/product/${product.slug}`))
      return
    }
    setSaved(v => !v)
    const res = await fetch('/api/wishlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id }),
    })
    if (res.ok) {
      const data = await res.json()
      setSaved(data.saved)
      toast({ title: data.saved ? 'Saved to wishlist' : 'Removed from wishlist' })
    }
  }

  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary/60">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images[0] || '/logo-icon.png'} alt={product.name}
            className="img-zoom h-full w-full object-cover" loading="lazy"
          />
          {product.images[1] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.images[1]} alt="" aria-hidden="true"
              className="img-zoom absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" loading="lazy" />
          )}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isNewArrival && (
            <span className="bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-soft">New</span>
          )}
          {off > 0 && (
            <span className="bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">{off}% Off</span>
          )}
          {product.stock === 0 && (
            <span className="bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink">Sold Out</span>
          )}
        </div>
        <button
          onClick={toggleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow-sm transition-colors hover:bg-white"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-gold text-gold' : 'text-ink'}`} />
        </button>
        {product.stock > 0 && (
          <button
            onClick={() => addItem(product.id, product.sizes[0] ?? null, 1)}
            disabled={busy}
            className="absolute inset-x-0 bottom-0 flex w-full items-center justify-center gap-2 bg-ink/90 py-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-white opacity-0 backdrop-blur transition-all duration-300 group-hover:opacity-100 hover:bg-gold disabled:opacity-70"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-3.5 w-3.5" />}
            {busy ? 'Adding' : 'Add to Bag'}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3.5 pb-2">
        {product.categoryName && (
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{product.categoryName}</span>
        )}
        <Link href={`/product/${product.slug}`} className="mt-1 font-display text-[15px] leading-snug hover:text-gold-dark transition-colors">
          {product.name}
        </Link>
        {product.reviewCount > 0 && (
          <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <StarRating rating={product.rating} size={12} /> {product.reviewCount}
          </span>
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-2.5">
          <span className="text-sm font-semibold text-ink">{formatINR(product.price)}</span>
          {product.mrp > product.price && (
            <span className="text-xs text-muted-foreground line-through">{formatINR(product.mrp)}</span>
          )}
        </div>
      </div>
    </div>
  )
}
