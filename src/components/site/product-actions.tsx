'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Loader2, Minus, Plus, ShoppingBag, Truck } from 'lucide-react'
import { useCart, useSession } from '@/components/site/providers'
import { toast } from '@/hooks/use-toast'
import type { ProductDTO } from '@/lib/types'

const loginHref = (slug: string) => `/login?next=${encodeURIComponent(`/product/${slug}`)}`

export function ProductActions({ product }: { product: ProductDTO }) {
  const router = useRouter()
  const { addItem, adding, setDrawerOpen } = useCart()
  const { user } = useSession()

  const [size, setSize] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [saved, setSaved] = useState(false)
  const [wishBusy, setWishBusy] = useState(false)
  const [pin, setPin] = useState('')

  const busy = adding === product.id
  const soldOut = product.stock === 0
  const hasSizes = product.sizes.length > 0
  const sizeRequired = hasSizes && !size

  const addToBag = async (checkout: boolean) => {
    if (sizeRequired) {
      toast({
        title: 'Please select a size',
        description: 'Choose a size before adding this piece to your bag.',
        variant: 'destructive',
      })
      return
    }
    if (soldOut) {
      toast({
        title: 'Sold out',
        description: 'This ensemble is currently unavailable.',
        variant: 'destructive',
      })
      return
    }
    const ok = await addItem(product.id, size, qty)
    if (ok && checkout) {
      setDrawerOpen(false)
      router.push('/checkout')
    }
  }

  const toggleWishlist = async () => {
    if (!user) {
      toast({ title: 'Please sign in', description: 'Sign in to save this piece to your wishlist.' })
      router.push(loginHref(product.slug))
      return
    }
    setWishBusy(true)
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      })
      if (res.status === 401) {
        toast({ title: 'Please sign in', description: 'Your session has expired. Please sign in again.', variant: 'destructive' })
        router.push(loginHref(product.slug))
        return
      }
      if (res.ok) {
        const data = await res.json()
        setSaved(Boolean(data.saved))
        toast({ title: data.saved ? 'Saved to wishlist' : 'Removed from wishlist' })
      } else {
        const data = await res.json().catch(() => ({ error: undefined }) as { error?: string })
        toast({
          title: 'Could not update wishlist',
          description: data.error ?? 'Please try again.',
          variant: 'destructive',
        })
      }
    } catch (err) {
      console.error(err)
      toast({ title: 'Could not update wishlist', description: 'Please check your connection and try again.', variant: 'destructive' })
    } finally {
      setWishBusy(false)
    }
  }

  const checkDelivery = () => {
    if (!/^\d{6}$/.test(pin.trim())) {
      toast({
        title: 'Invalid PIN code',
        description: 'Please enter a valid 6-digit PIN code.',
        variant: 'destructive',
      })
      return
    }
    const eta = new Date()
    eta.setDate(eta.getDate() + 7)
    toast({
      title: `Delivery by ${eta.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
      description: 'Free insured shipping above ₹999 · COD available',
    })
  }

  return (
    <div className="mt-8">
      {/* Size selector */}
      {hasSizes && (
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Select Size</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(size === s ? null : s)}
                aria-pressed={size === s}
                className={`flex min-h-11 min-w-12 items-center justify-center border px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${
                  size === s ? 'border-ink bg-ink text-white' : 'border-ink/25 hover:border-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity + low stock note */}
      <div className="mt-6">
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Quantity</span>
        <div className="mt-3 flex flex-wrap items-center gap-5">
          <div className="flex items-center border border-ink/25">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="flex h-11 w-11 items-center justify-center text-ink transition-colors hover:text-gold-dark disabled:opacity-40 disabled:hover:text-ink"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium" aria-live="polite">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              disabled={qty >= 10}
              aria-label="Increase quantity"
              className="flex h-11 w-11 items-center justify-center text-ink transition-colors hover:text-gold-dark disabled:opacity-40 disabled:hover:text-ink"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {product.stock > 0 && product.stock <= 5 && (
            <span className="text-xs text-destructive">Only {product.stock} left in stock</span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-7 flex flex-wrap items-stretch gap-3">
        <button
          type="button"
          onClick={() => addToBag(false)}
          disabled={busy || soldOut}
          className="inline-flex min-h-14 flex-1 items-center justify-center gap-2.5 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
          {busy ? 'Adding' : 'Add to Bag'}
        </button>
        <button
          type="button"
          onClick={() => addToBag(true)}
          disabled={busy || soldOut}
          className="inline-flex min-h-14 flex-1 items-center justify-center border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          Buy it Now
        </button>
        <button
          type="button"
          onClick={toggleWishlist}
          disabled={wishBusy}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className="inline-flex h-14 w-14 shrink-0 items-center justify-center border border-ink/25 text-ink transition-colors hover:border-gold hover:text-gold-dark disabled:opacity-60"
        >
          {wishBusy ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Heart className={`h-5 w-5 ${saved ? 'fill-gold text-gold' : ''}`} />
          )}
        </button>
      </div>
      {soldOut && <p className="mt-4 text-xs text-destructive">This ensemble is currently sold out.</p>}

      {/* Delivery checker */}
      <div className="mt-7">
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Delivery</span>
        <div className="mt-3 flex max-w-md items-stretch border border-ink/25 transition-colors focus-within:border-gold">
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            placeholder="Enter 6-digit PIN code"
            aria-label="Delivery PIN code"
            className="h-11 min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={checkDelivery}
            className="h-11 shrink-0 bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-gold"
          >
            Check
          </button>
        </div>
        <p className="mt-4 flex items-center gap-2.5 text-[13px] text-muted-foreground">
          <Truck className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          Free insured shipping above ₹999 · COD available
        </p>
      </div>
    </div>
  )
}
