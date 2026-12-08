'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Minus, Plus, X, ShoppingBag, Tag, Loader2 } from 'lucide-react'
import { useCart } from '@/components/site/providers'
import { formatINR } from '@/lib/types'
import { toast } from '@/hooks/use-toast'

export default function CartPage() {
  const { summary, loading, updateItem, removeItem } = useCart()
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const stored = sessionStorage.getItem('sv_coupon')
    if (stored && summary.subtotal > 0) applyCouponCode(stored, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary.subtotal > 0])

  const applyCouponCode = async (code: string, silent = false) => {
    if (!code.trim()) return
    setBusy(true)
    try {
      const res = await fetch('/api/coupon', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: summary.subtotal }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (!silent) toast({ title: 'Coupon issue', description: data.error, variant: 'destructive' })
        sessionStorage.removeItem('sv_coupon')
        setApplied(null)
        return
      }
      setApplied({ code: data.code, discount: data.discount })
      sessionStorage.setItem('sv_coupon', data.code)
      if (!silent) toast({ title: `Coupon ${data.code} applied`, description: `You saved ${formatINR(data.discount)}` })
    } finally {
      setBusy(false)
    }
  }

  const removeCoupon = () => {
    sessionStorage.removeItem('sv_coupon')
    setApplied(null)
    setCoupon('')
  }

  const shipping = summary.subtotal - (applied?.discount ?? 0) >= summary.freeShippingAbove ? 0 : summary.flatShipping
  const estimatedTotal = summary.subtotal - (applied?.discount ?? 0) + shipping

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="h-8 w-48 animate-pulse bg-muted" />
        <div className="mt-10 h-64 animate-pulse bg-muted/60" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
      {/* heading */}
      <div className="text-center">
        <h1 className="font-display text-3xl sm:text-4xl">Your Bag</h1>
        <p className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {summary.count === 0 ? 'Nothing saved yet' : `${summary.count} piece${summary.count > 1 ? 's' : ''} awaiting their bride`}
        </p>
      </div>

      {summary.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-5 text-center">
          <ShoppingBag className="h-12 w-12 text-gold/50" />
          <p className="font-display text-xl">Your bag is empty</p>
          <p className="max-w-sm text-sm text-muted-foreground">Every bride&apos;s story begins with a first pick — discover handcrafted lehengas, sarees & gowns.</p>
          <Link href="/shop" className="mt-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold">
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr,380px]">
          {/* items */}
          <div>
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {summary.items.map(item => (
                <li key={item.id} className="flex gap-5 sm:gap-8 py-7">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.product.images[0]} alt={item.product.name} className="h-36 w-[108px] sm:h-40 sm:w-[135px] shrink-0 object-cover" />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{item.product.categoryName}</span>
                        <Link href={`/product/${item.product.slug}`} className="mt-1 block font-display text-[15px] leading-snug hover:text-gold-dark sm:text-base">
                          {item.product.name}
                        </Link>
                        {item.size && <span className="mt-1 inline-block border border-border px-2 py-0.5 text-[11px] text-muted-foreground">Size: {item.size}</span>}
                      </div>
                      <button onClick={() => removeItem(item.id)} aria-label="Remove" className="p-1.5 text-muted-foreground hover:text-destructive">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-4">
                      <div className="flex items-center border border-border">
                        <button aria-label="Decrease quantity" onClick={() => updateItem(item.id, item.qty - 1)} className="p-2 hover:bg-accent"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-10 text-center text-sm">{item.qty}</span>
                        <button aria-label="Increase quantity" onClick={() => updateItem(item.id, item.qty + 1)} className="p-2 hover:bg-accent"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold">{formatINR(item.product.price * item.qty)}</span>
                        <span className="ml-2 text-xs text-muted-foreground line-through">{formatINR(item.product.mrp * item.qty)}</span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center gap-4">
              <Link href="/shop" className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-gold-dark">← Continue shopping</Link>
            </div>
          </div>

          {/* summary */}
          <aside className="lg:sticky lg:top-28 self-start">
            <div className="border border-border/70 bg-card p-6">
              <h2 className="font-display text-xl">Order Summary</h2>

              {/* coupon */}
              <div className="mt-5">
                {applied ? (
                  <div className="flex items-center justify-between border border-gold/40 bg-accent/30 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm"><Tag className="h-4 w-4 text-gold-dark" /> {applied.code}</span>
                    <button onClick={removeCoupon} className="text-xs uppercase tracking-widest text-muted-foreground hover:text-destructive">Remove</button>
                  </div>
                ) : (
                  <div className="flex">
                    <input
                      value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())}
                      placeholder="Coupon code (e.g. WELCOME10)"
                      className="flex-1 border border-border px-4 py-3 text-sm outline-none focus:border-gold"
                    />
                    <button disabled={busy || !coupon.trim()} onClick={() => applyCouponCode(coupon)} className="bg-ink px-4 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-gold disabled:opacity-50">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                    </button>
                  </div>
                )}
              </div>

              <dl className="mt-6 space-y-3 border-t border-border/70 pt-5 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal ({summary.count} items)</dt><dd>{formatINR(summary.subtotal)}</dd></div>
                {applied && (
                  <div className="flex justify-between text-gold-dark"><dt>Coupon discount</dt><dd>-{formatINR(applied.discount)}</dd></div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd>{shipping === 0 ? <span className="text-gold-dark">Complimentary</span> : formatINR(shipping)}</dd>
                </div>
                <div className="flex justify-between border-t border-border/70 pt-4 text-base font-semibold">
                  <dt>Estimated Total</dt><dd className="font-display text-xl">{formatINR(estimatedTotal)}</dd>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <dt>You save on MRP</dt><dd>{formatINR(Math.max(0, summary.mrpTotal - summary.subtotal))}</dd>
                </div>
              </dl>

              {summary.subtotal < summary.freeShippingAbove && (
                <div className="mt-5">
                  <div className="h-1 w-full bg-muted">
                    <div className="h-full bg-gold transition-all" style={{ width: `${Math.min(100, (summary.subtotal / summary.freeShippingAbove) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Add {formatINR(summary.freeShippingAbove - summary.subtotal)} more for complimentary shipping
                  </p>
                </div>
              )}

              <Link
                href="/checkout"
                className="mt-6 block w-full bg-ink py-4 text-center text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
              >
                Proceed to Checkout
              </Link>
              <p className="mt-4 text-center text-[11px] text-muted-foreground">Secure checkout · Razorpay & Cash on Delivery</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
