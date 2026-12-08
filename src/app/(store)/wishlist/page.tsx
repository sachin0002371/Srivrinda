'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Heart, Lock } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/components/site/product-card'
import type { ProductDTO } from '@/lib/types'

interface WishlistItem {
  id: string
  product: ProductDTO
}

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[] | null>(null)
  const [signInRequired, setSignInRequired] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/wishlist', { cache: 'no-store' })
      if (res.status === 401) {
        setSignInRequired(true)
        return
      }
      const data = await res.json()
      setItems(Array.isArray(data.items) ? data.items : [])
    } catch {
      setItems([])
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      await load()
    })()
  }, [load])

  if (signInRequired) {
    return (
      <div className="flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-6 font-display text-2xl">Sign in to view your wishlist</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Your saved lehengas, sarees and ensembles are waiting — sign in to revisit your favourites.
        </p>
        <Link
          href="/login?next=/wishlist"
          className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          Sign In <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  if (!items) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-none" />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[3/4] w-full rounded-none" />
              <Skeleton className="h-4 w-3/4 rounded-none" />
              <Skeleton className="h-4 w-1/3 rounded-none" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl">My Wishlist</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {items.length} {items.length === 1 ? 'Piece' : 'Pieces'}
        </span>
      </header>

      {items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
            <Heart className="h-5 w-5" />
          </span>
          <h3 className="mt-6 font-display text-2xl">Nothing saved yet</h3>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Tap the heart on any piece you love and it will be kept here for you.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
          >
            Discover the Collections <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-7 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.id} product={item.product} wishlisted />
          ))}
        </div>
      )}
    </div>
  )
}
