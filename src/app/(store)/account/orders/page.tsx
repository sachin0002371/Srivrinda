'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Lock, Package } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatINR, type OrderDTO } from '@/lib/types'
import { OrderStatusBadge, PaymentBadge } from '@/components/site/order-status'

function SignInPrompt() {
  return (
    <div className="flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
        <Lock className="h-5 w-5" />
      </span>
      <h2 className="mt-6 font-display text-2xl">Please sign in</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Sign in to view your orders, track deliveries and manage payments.
      </p>
      <Link
        href="/login?next=/account/orders"
        className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
      >
        Sign In <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDTO[] | null>(null)
  const [signInRequired, setSignInRequired] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' })
      if (res.status === 401) {
        setSignInRequired(true)
        return
      }
      const data = await res.json()
      setOrders(Array.isArray(data.orders) ? data.orders : [])
    } catch {
      setOrders([])
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      await load()
    })()
  }, [load])

  if (signInRequired) return <SignInPrompt />

  if (!orders) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-56 w-full rounded-none" />
        ))}
      </div>
    )
  }

  const itemCount = (o: OrderDTO) => o.items?.reduce((n, i) => n + i.qty, 0) ?? 0

  return (
    <div>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl">My Orders</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
        </span>
      </header>

      {orders.length === 0 ? (
        <div className="mt-6 flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
            <Package className="h-5 w-5" />
          </span>
          <h3 className="mt-6 font-display text-2xl">No orders yet</h3>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Your couture journey awaits — explore the collections and place your first order.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
          >
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => {
            const thumbs = o.items?.slice(0, 4) ?? []
            const more = (o.items?.length ?? 0) - thumbs.length
            return (
              <li key={o.id} className="border border-border/70 bg-card p-6 transition-colors hover:border-gold-soft/60">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="font-medium">{o.orderNumber}</span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(o.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="ml-auto flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={o.status} />
                    <PaymentBadge paymentStatus={o.paymentStatus} paymentMethod={o.paymentMethod} />
                  </span>
                </div>

                {thumbs.length > 0 && (
                  <div className="mt-5 flex items-center gap-3">
                    {thumbs.map((item) => (
                      <div key={item.id} className="relative shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image || '/logo-icon.png'}
                          alt={item.name}
                          loading="lazy"
                          className="h-20 w-16 border border-border/50 object-cover"
                        />
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-[10px] font-semibold text-white">
                          {item.qty}
                        </span>
                      </div>
                    ))}
                    {more > 0 && (
                      <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
                        +{more} more
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border/60 pt-4">
                  <span className="text-sm text-muted-foreground">
                    {itemCount(o)} {itemCount(o) === 1 ? 'item' : 'items'}
                  </span>
                  <span className="text-base font-bold">{formatINR(o.total)}</span>
                  <Link
                    href={`/account/orders/${o.orderNumber}`}
                    className="ml-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] transition-colors hover:text-gold-dark"
                  >
                    View Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
