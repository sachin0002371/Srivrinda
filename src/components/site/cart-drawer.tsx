'use client'

import Link from 'next/link'
import { Minus, Plus, Trash2, ShoppingBag, X } from 'lucide-react'
import { useCart } from '@/components/site/providers'
import { formatINR } from '@/lib/types'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

export function CartDrawer() {
  const { summary, drawerOpen, setDrawerOpen, updateItem, removeItem } = useCart()
  const remainingForFree = Math.max(0, summary.freeShippingAbove - summary.subtotal)

  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="flex w-full flex-col bg-background sm:max-w-md">
        <SheetHeader className="border-b border-border/70 pr-2">
          <SheetTitle className="font-display text-xl flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-gold" /> Your Bag
            <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs font-sans">{summary.count}</span>
          </SheetTitle>
        </SheetHeader>

        {summary.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-muted-foreground/40" />
            <p className="font-display text-lg">Your bag is empty</p>
            <p className="text-sm text-muted-foreground">Every bride&apos;s story begins with a first pick.</p>
            <Link href="/shop" onClick={() => setDrawerOpen(false)} className="mt-2 bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-white hover:bg-gold transition-colors">
              Explore Collections
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 scrollbar-thin">
              <div className="mb-4 rounded-none border border-gold/30 bg-accent/30 px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-gold-dark">
                {remainingForFree > 0
                  ? `Add ${formatINR(remainingForFree)} more for complimentary shipping`
                  : 'Complimentary shipping unlocked'}
              </div>
              <ul className="space-y-5">
                {summary.items.map(item => (
                  <li key={item.id} className="flex gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.product.images[0]} alt={item.product.name} className="h-28 w-20 shrink-0 object-cover" />
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/product/${item.product.slug}`} onClick={() => setDrawerOpen(false)} className="font-display text-sm leading-snug hover:text-gold-dark">
                          {item.product.name}
                        </Link>
                        <button aria-label="Remove item" onClick={() => removeItem(item.id)} className="p-1 text-muted-foreground hover:text-destructive">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {item.size && <span className="mt-0.5 text-xs text-muted-foreground">Size: {item.size}</span>}
                      <span className="mt-1 text-sm font-semibold">{formatINR(item.product.price)}</span>
                      <div className="mt-auto flex items-center gap-3 pt-2">
                        <div className="flex items-center border border-border">
                          <button aria-label="Decrease" onClick={() => updateItem(item.id, item.qty - 1)} className="p-1.5 hover:bg-accent"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-8 text-center text-xs">{item.qty}</span>
                          <button aria-label="Increase" onClick={() => updateItem(item.id, item.qty + 1)} className="p-1.5 hover:bg-accent"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border/70 px-5 py-4 space-y-1.5">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatINR(summary.subtotal)}</span></div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Shipping</span>
                <span>{summary.subtotal >= summary.freeShippingAbove ? 'Complimentary' : `Charged at checkout (${formatINR(summary.flatShipping)})`}</span>
              </div>
              <div className="flex gap-3 pt-3">
                <Link href="/cart" onClick={() => setDrawerOpen(false)} className="flex-1 border border-ink py-3 text-center text-xs font-semibold uppercase tracking-[0.25em] hover:bg-ink hover:text-white transition-colors">
                  View Bag
                </Link>
                <Link href="/checkout" onClick={() => setDrawerOpen(false)} className="flex-1 bg-ink py-3 text-center text-xs font-semibold uppercase tracking-[0.25em] text-white hover:bg-gold transition-colors">
                  Checkout
                </Link>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
