'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { AlertCircle, ArrowLeft, ExternalLink, MapPin, Printer, User } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { OrderStatusBadge, OrderTimeline, PaymentBadge } from '@/components/site/order-status'
import { toast } from '@/hooks/use-toast'
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from '@/lib/constants'
import { formatINR, type OrderDTO } from '@/lib/types'

interface ShippingAddress {
  fullName?: string
  phone?: string
  line1?: string
  line2?: string
  city?: string
  state?: string
  pincode?: string
}

interface OrderDetailResponse {
  order: OrderDTO
  shippingAddress?: ShippingAddress
}

const CARD = 'border border-border/70 bg-card'
const CARD_HEADER =
  'flex items-center gap-2 border-b border-border/70 px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground'
const PRIMARY_BTN =
  'inline-flex min-h-11 w-full items-center justify-center bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex min-h-11 items-center justify-center border border-border/70 bg-card px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:border-gold hover:text-gold-dark'

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<OrderDTO | null>(null)
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Update form state (seeded from fetched order)
  const [formStatus, setFormStatus] = useState<string>('PENDING')
  const [tracking, setTracking] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setNotFound(false)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`)
      const data = (await res.json()) as OrderDetailResponse & { error?: string }
      if (res.status === 404) {
        setNotFound(true)
        return
      }
      if (!res.ok) throw new Error(data.error || 'Failed to load order')
      setOrder(data.order)
      setShippingAddress(data.shippingAddress ?? null)
      setFormStatus(data.order.status)
      setTracking(data.order.trackingNumber ?? '')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load order')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (!order) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: formStatus,
          trackingNumber: tracking.trim(),
          note: note.trim() || undefined,
        }),
      })
      const data = (await res.json()) as { order?: OrderDTO; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to update order')
      toast({ title: 'Order updated', description: 'Customer timeline synced' })
      setNote('')
      await load()
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 p-6 lg:p-8">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
          <div className="space-y-6">
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="mt-4 h-24 w-full" />
            </div>
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
          <div className="space-y-6">
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-40 w-full" />
            </div>
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-56 w-full" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="p-6 lg:p-8">
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-24 text-center">
          <AlertCircle className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-2xl">Order not found</p>
          <p className="text-sm text-muted-foreground">The order you are looking for does not exist.</p>
          <Link href="/admin/orders" className={SECONDARY_BTN}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to orders
          </Link>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="p-6 lg:p-8">
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-24 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-2xl">{error || 'Order could not be loaded'}</p>
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  const items = order.items ?? []
  const events = order.events ?? []
  const methodLabel = order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay'

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <Link
          href="/admin/orders"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-gold-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Order {order.orderNumber}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Placed{' '}
              {new Date(order.createdAt).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentBadge paymentStatus={order.paymentStatus} paymentMethod={order.paymentMethod} />
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
        {/* LEFT column */}
        <div className="space-y-6">
          {/* Items */}
          <section className={CARD}>
            <div className={CARD_HEADER}>
              <span className="text-gold-dark">Items</span>
              <span className="ml-auto font-normal text-muted-foreground/80">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div>
              {items.map((it) => (
                <div key={it.id} className="flex flex-wrap items-center gap-4 border-b border-border/60 px-5 py-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={it.image}
                    alt={it.name}
                    className="h-24 w-18 border border-border/60 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <a
                      href={`/product/${it.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium hover:text-gold-dark"
                    >
                      {it.name}
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {it.size && (
                        <span className="inline-flex rounded-full border border-border/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                          Size {it.size}
                        </span>
                      )}
                      <span className="text-sm text-muted-foreground">
                        {it.qty} × {formatINR(it.price)}
                      </span>
                    </div>
                  </div>
                  <p className="font-semibold">{formatINR(it.qty * it.price)}</p>
                </div>
              ))}
              {items.length === 0 && (
                <p className="px-5 py-6 text-sm text-muted-foreground">No items on this order.</p>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 px-5 py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Discount{order.couponCode ? ` · ${order.couponCode}` : ''}
                  </span>
                  <span className="text-gold-dark">−{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shipping Fee</span>
                <span>{order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <span className="text-xs font-semibold uppercase tracking-[0.2em]">Total</span>
                <span className="font-display text-xl font-bold">{formatINR(order.total)}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                <PaymentBadge paymentStatus={order.paymentStatus} paymentMethod={order.paymentMethod} />
                <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground">{methodLabel}</span>
              </div>
              {order.razorpayOrderId && (
                <p className="font-mono text-xs text-muted-foreground">
                  Payment ID · {order.razorpayOrderId}
                </p>
              )}
            </div>
          </section>

          {/* Shipping address */}
          <section className={CARD}>
            <div className={CARD_HEADER}>
              <MapPin className="h-4 w-4 text-gold-dark" /> Shipping Address
            </div>
            <div className="space-y-1 px-5 py-4 text-sm">
              <p className="font-medium">{shippingAddress?.fullName ?? order.customerName}</p>
              <p className="text-muted-foreground">{shippingAddress?.phone ?? order.phone}</p>
              <p className="pt-2 text-muted-foreground">{shippingAddress?.line1 ?? '—'}</p>
              {shippingAddress?.line2 && <p className="text-muted-foreground">{shippingAddress.line2}</p>}
              <p className="text-muted-foreground">
                {shippingAddress?.city ?? ''}
                {shippingAddress?.state ? `${shippingAddress.city ? ', ' : ''}${shippingAddress.state}` : ''}
                {shippingAddress?.pincode ? ` — ${shippingAddress.pincode}` : ''}
              </p>
            </div>
          </section>

          {/* Customer */}
          <section className={CARD}>
            <div className={CARD_HEADER}>
              <User className="h-4 w-4 text-gold-dark" /> Customer
            </div>
            <div className="px-5 py-4 text-sm">
              <p className="font-medium">{order.customerName}</p>
              <p className="text-muted-foreground">{order.email}</p>
              {order.phone && <p className="text-muted-foreground">{order.phone}</p>}
              <p className="mt-3 text-xs uppercase tracking-[0.15em] text-muted-foreground/70">
                Customer profile page coming soon
              </p>
            </div>
          </section>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          {/* Timeline */}
          <section className={CARD}>
            <div className={CARD_HEADER}>
              <span className="text-gold-dark">Timeline</span>
            </div>
            <div className="px-5 py-5">
              {events.length > 0 ? (
                <OrderTimeline events={events} />
              ) : (
                <p className="text-sm text-muted-foreground">No timeline events yet.</p>
              )}
            </div>
          </section>

          {/* Update status */}
          <section className={CARD}>
            <div className={CARD_HEADER}>
              <span className="text-gold-dark">Update Status</span>
            </div>
            <div className="space-y-4 px-5 py-5">
              <div className="space-y-1.5">
                <Label htmlFor="order-status" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Status
                </Label>
                <Select value={formStatus} onValueChange={setFormStatus}>
                  <SelectTrigger id="order-status" className="h-11 w-full">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {ORDER_STATUS_LABELS[s] ?? s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tracking-number" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Tracking Number
                </Label>
                <Input
                  id="tracking-number"
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="AWB / tracking number"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="order-note" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Note
                </Label>
                <Textarea
                  id="order-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note added to customer timeline, e.g. 'Shipped via Blue Dart'"
                  className="min-h-24"
                />
              </div>
              <button type="button" onClick={() => void save()} disabled={saving} className={PRIMARY_BTN}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </section>

          {/* Quick actions */}
          <section className={CARD}>
            <div className="px-5 py-5">
              <button type="button" onClick={() => window.print()} className={`${SECONDARY_BTN} w-full`}>
                <Printer className="mr-2 h-4 w-4" /> Print Invoice
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
