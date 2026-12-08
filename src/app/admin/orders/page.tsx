'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, ChevronRight, Package, Search } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { OrderStatusBadge, PaymentBadge } from '@/components/site/order-status'
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from '@/lib/constants'
import { formatINR, type OrderDTO } from '@/lib/types'

interface OrdersResponse {
  orders: OrderDTO[]
  total: number
  page: number
  totalPages: number
}

function placedAt(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`
}

const SECONDARY_BTN =
  'inline-flex min-h-11 items-center justify-center border border-border/70 bg-card px-5 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40'

export default function AdminOrdersPage() {
  const router = useRouter()
  const [status, setStatus] = useState<string>('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (status !== 'ALL') params.set('status', status)
        if (search) params.set('search', search)
        params.set('page', String(page))
        const res = await fetch(`/api/admin/orders?${params.toString()}`)
        const data = (await res.json()) as OrdersResponse & { error?: string }
        if (!res.ok) throw new Error(data.error || 'Failed to load orders')
        if (!cancelled) {
          setOrders(data.orders)
          setTotal(data.total)
          setTotalPages(data.totalPages)
          setError(null)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load orders')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [status, search, page])

  const filters: string[] = ['ALL', ...ORDER_STATUSES]

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Orders</h1>
            <p className="mt-1 text-sm text-muted-foreground">Track every order from payment to delivery</p>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {loading ? 'Loading' : `${total} ${total === 1 ? 'order' : 'orders'} total`}
          </p>
        </div>
      </header>

      {/* Search + status filters */}
      <div className="mb-5 space-y-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Order #, name, email or phone"
            className="h-11 pl-9"
          />
        </div>
        <div className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setStatus(f)
                setPage(1)
              }}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${
                status === f
                  ? 'bg-ink text-white hover:bg-gold'
                  : 'border border-border/70 bg-card text-ink hover:border-gold hover:text-gold-dark'
              }`}
            >
              {f === 'ALL' ? 'All Orders' : (ORDER_STATUS_LABELS[f] ?? f)}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-16 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-lg">{error}</p>
          <button type="button" onClick={() => setPage(1)} className={SECONDARY_BTN}>
            Retry
          </button>
        </div>
      ) : !loading && orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Package className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-lg">No orders match these filters</p>
          <p className="text-sm text-muted-foreground">Try a different status or search term.</p>
        </div>
      ) : (
        <div className="border border-border/70 bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70 hover:bg-transparent">
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Order</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Customer</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Items</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Total</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Status</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Payment</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={`sk-${i}`} className="border-border/60">
                        {Array.from({ length: 7 }).map((__, j) => (
                          <TableCell key={j} className="px-4 py-4">
                            <Skeleton className="h-4 w-24" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : orders.map((o) => {
                      const items = o.items ?? []
                      return (
                        <TableRow
                          key={o.id}
                          className="cursor-pointer border-border/60 hover:bg-accent/30"
                          onClick={() => router.push(`/admin/orders/${o.orderNumber}`)}
                        >
                          <TableCell className="px-4 py-3">
                            <Link
                              href={`/admin/orders/${o.orderNumber}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-semibold hover:text-gold-dark"
                            >
                              {o.orderNumber}
                            </Link>
                            <p className="text-xs text-muted-foreground">{placedAt(o.createdAt)}</p>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <p className="font-medium">{o.customerName}</p>
                            <p className="text-xs text-muted-foreground">{o.email}</p>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {items.length === 0 ? (
                                <span className="text-xs text-muted-foreground">—</span>
                              ) : (
                                <>
                                  {items.slice(0, 3).map((it) => (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      key={it.id}
                                      src={it.image}
                                      alt={it.name}
                                      className="h-10 w-8 border border-border/60 object-cover"
                                    />
                                  ))}
                                  {items.length > 3 && (
                                    <span className="inline-flex h-10 items-center rounded border border-border/70 bg-accent/40 px-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                      +{items.length - 3}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <p className="font-semibold">{formatINR(o.total)}</p>
                            <span className="mt-1 inline-flex rounded-full border border-border/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                              {o.paymentMethod === 'COD' ? 'COD' : 'Razorpay'}
                            </span>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <OrderStatusBadge status={o.status} />
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <PaymentBadge paymentStatus={o.paymentStatus} paymentMethod={o.paymentMethod} />
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right">
                            <Link
                              href={`/admin/orders/${o.orderNumber}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-gold-dark"
                            >
                              <ChevronRight className="h-5 w-5" />
                              <span className="sr-only">View order {o.orderNumber}</span>
                            </Link>
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Page {page} of {Math.max(totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={SECONDARY_BTN}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
                className={SECONDARY_BTN}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
