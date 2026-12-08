'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Loader2, Lock, MapPin, Truck, XCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatINR, type OrderDTO } from '@/lib/types'
import { OrderStatusBadge, OrderTimeline, PaymentBadge } from '@/components/site/order-status'
import { toast } from '@/hooks/use-toast'

interface PaymentIntent {
  razorpayOrderId: string
  amount: number
  currency: string
  keyId: string
  demo: boolean
  prefill: { name: string; email: string; contact: string }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false)
      return
    }
    const w = window as { Razorpay?: unknown }
    if (w.Razorpay) {
      resolve(true)
      return
    }
    const src = 'https://checkout.razorpay.com/v1/checkout.js'
    let script = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = src
      script.async = true
      document.body.appendChild(script)
    }
    script.addEventListener('load', () => resolve(true), { once: true })
    script.addEventListener('error', () => resolve(false), { once: true })
  })
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<OrderDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [signInRequired, setSignInRequired] = useState(false)

  const [paying, setPaying] = useState(false)
  const [demoPayment, setDemoPayment] = useState<PaymentIntent | null>(null)
  const [demoPaying, setDemoPaying] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${id}`, { cache: 'no-store' })
      if (res.status === 401) {
        setSignInRequired(true)
        return
      }
      if (res.status === 404) {
        setNotFound(true)
        return
      }
      const data = await res.json()
      setOrder(data.order ?? null)
      setNotFound(!data.order)
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const verifyPayment = async (
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
  ): Promise<boolean> => {
    if (!order) return false
    try {
      const res = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: razorpaySignature,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({
          title: 'Payment verification failed',
          description: data.error ?? 'Please contact support for assistance.',
          variant: 'destructive',
        })
        return false
      }
      toast({
        title: 'Payment successful',
        description: `Payment for order ${order.orderNumber} is confirmed.`,
      })
      await load()
      return true
    } catch {
      toast({
        title: 'Payment verification failed',
        description: 'Something went wrong while confirming your payment.',
        variant: 'destructive',
      })
      return false
    }
  }

  const reportPaymentFailed = async () => {
    if (!order) return
    await fetch('/api/payment/failed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: order.orderNumber }),
    }).catch(() => {})
  }

  const startPayment = async () => {
    if (!order) return
    setPaying(true)
    try {
      const res = await fetch(`/api/orders/${order.id}/pay`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast({
          title: 'Payment unavailable',
          description: data.error ?? 'Could not start the payment. Please try again.',
          variant: 'destructive',
        })
        return
      }
      const payment = data.payment as PaymentIntent
      if (payment.demo) {
        setDemoPayment(payment)
        return
      }
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        toast({
          title: 'Payment gateway unavailable',
          description: 'Could not load the payment window. Please try again.',
          variant: 'destructive',
        })
        return
      }
      const Razorpay = (window as { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay
      if (!Razorpay) {
        toast({ title: 'Payment gateway unavailable', variant: 'destructive' })
        return
      }
      const rzp = new Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: 'INR',
        name: 'Sri Vrinda',
        description: 'Order ' + order.orderNumber,
        order_id: payment.razorpayOrderId,
        prefill: payment.prefill,
        theme: { color: '#b08d57' },
        handler: (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          void verifyPayment(resp.razorpay_order_id, resp.razorpay_payment_id, resp.razorpay_signature)
        },
        modal: {
          ondismiss: () => {
            void reportPaymentFailed()
          },
        },
      })
      rzp.open()
    } catch {
      toast({
        title: 'Payment unavailable',
        description: 'Could not start the payment. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setPaying(false)
    }
  }

  const closeDemoDialog = (report: boolean) => {
    setDemoPayment(null)
    if (report) void reportPaymentFailed()
  }

  const payDemo = async () => {
    if (!demoPayment) return
    setDemoPaying(true)
    try {
      const ok = await verifyPayment(demoPayment.razorpayOrderId, 'pay_demo_' + Date.now(), 'demo')
      if (ok) setDemoPayment(null)
    } finally {
      setDemoPaying(false)
    }
  }

  const cancelOrder = async () => {
    if (!order) return
    setCancelling(true)
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, { method: 'POST' })
      const data = await res.json().catch(() => ({}) as { error?: string })
      if (!res.ok) {
        toast({
          title: 'Could not cancel order',
          description: data.error ?? 'Please try again or contact support.',
          variant: 'destructive',
        })
        return
      }
      toast({
        title: 'Order cancelled',
        description: `Order ${order.orderNumber} has been cancelled.`,
      })
      await load()
    } catch {
      toast({ title: 'Could not cancel order', variant: 'destructive' })
    } finally {
      setCancelling(false)
    }
  }

  if (signInRequired) {
    return (
      <div className="flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-6 font-display text-2xl">Please sign in</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Sign in to view this order and manage payments.
        </p>
        <Link
          href={`/login?next=/account/orders/${id}`}
          className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          Sign In <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr,360px]">
        <div className="space-y-6">
          <Skeleton className="h-8 w-56 rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-56 w-full rounded-none" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-none" />
          <Skeleton className="h-40 w-full rounded-none" />
        </div>
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div className="flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
          <XCircle className="h-5 w-5" />
        </span>
        <h2 className="mt-6 font-display text-2xl">Order not found</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          We could not find this order. It may have been placed with a different account.
        </p>
        <Link
          href="/account/orders"
          className="mt-8 inline-flex items-center gap-2 border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
        >
          <ArrowLeft className="h-4 w-4" /> All Orders
        </Link>
      </div>
    )
  }

  const items = order.items ?? []
  const events = order.events ?? []
  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED'
  const canPay =
    order.paymentMethod === 'RAZORPAY' &&
    order.paymentStatus === 'PENDING' &&
    order.status !== 'CANCELLED'
  const paymentMethodLabel = order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay · Online'

  return (
    <div className="min-w-0">
      <Link
        href="/account/orders"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All Orders
      </Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr,360px]">
        {/* ---------------- LEFT ---------------- */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <h2 className="font-display text-2xl">Order {order.orderNumber}</h2>
            <span className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} />
              <PaymentBadge paymentStatus={order.paymentStatus} paymentMethod={order.paymentMethod} />
            </span>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>

          <ul className="mt-6 divide-y divide-border/60 border border-border/70 bg-card">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image || '/logo-icon.png'}
                  alt={item.name}
                  loading="lazy"
                  className="h-24 w-18 shrink-0 border border-border/50 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${item.slug}`}
                    className="text-sm font-medium transition-colors hover:text-gold-dark"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.size && <>Size: {item.size}</>}
                    {item.size && <span className="mx-1.5">·</span>}
                    Qty: {item.qty}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{formatINR(item.price * item.qty)}</p>
                  {item.qty > 1 && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatINR(item.price)} each</p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 border border-border/70 bg-card p-6">
            <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Order Summary</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-baseline justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatINR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted-foreground">
                    Discount{order.couponCode ? ` · Coupon ${order.couponCode}` : ''}
                  </dt>
                  <dd className="text-gold-dark">-{formatINR(order.discount)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>
                  {order.shippingFee === 0 ? (
                    <span className="text-gold-dark">Free</span>
                  ) : (
                    formatINR(order.shippingFee)
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-border/60 pt-3">
                <dt className="text-xs uppercase tracking-[0.2em]">Total</dt>
                <dd className="text-lg font-bold">{formatINR(order.total)}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-muted-foreground">Payment Method</dt>
                <dd>{paymentMethodLabel}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* ---------------- RIGHT ---------------- */}
        <div className="space-y-6">
          {events.length > 0 && (
            <div className="border border-border/70 bg-card p-6">
              <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Order Timeline</h3>
              <div className="mt-6">
                <OrderTimeline events={events} />
              </div>
            </div>
          )}

          <div className="border border-border/70 bg-card p-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />
              <div className="min-w-0">
                <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Shipping To</h3>
                <p className="mt-2 text-sm font-medium">{order.customerName}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{order.phone}</p>
              </div>
            </div>
            {order.trackingNumber && (
              <div className="mt-5 flex items-start gap-3 border-t border-border/60 pt-5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />
                <div className="min-w-0">
                  <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Tracking Number</h3>
                  <p className="mt-1.5 text-sm font-medium">{order.trackingNumber}</p>
                </div>
              </div>
            )}
          </div>

          {(canPay || canCancel) && (
            <div className="space-y-3 border border-border/70 bg-card p-6">
              {canPay && (
                <button
                  type="button"
                  onClick={startPayment}
                  disabled={paying}
                  className="flex w-full items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {paying && <Loader2 className="h-4 w-4 animate-spin" />}
                  {paying ? 'Starting Payment' : `Pay ${formatINR(order.total)}`}
                </button>
              )}
              {canCancel && (
                <button
                  type="button"
                  onClick={cancelOrder}
                  disabled={cancelling}
                  className="flex w-full items-center justify-center gap-2 border border-destructive/50 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-destructive transition-colors hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                  {cancelling ? 'Cancelling' : 'Cancel Order'}
                </button>
              )}
              <p className="pt-1 text-center text-[11px] text-muted-foreground">
                Need help with this order?{' '}
                <Link href="/contact" className="underline underline-offset-4 hover:text-gold-dark">
                  Contact us
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- DEMO PAYMENT DIALOG ---------------- */}
      <Dialog
        open={demoPayment !== null}
        onOpenChange={(open) => {
          if (!open) closeDemoDialog(true)
        }}
      >
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-8">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl">Complete Payment (Demo Mode)</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Razorpay keys are not configured on this environment, so payments run in demo mode.
            </DialogDescription>
          </DialogHeader>
          {demoPayment && order && (
            <div className="space-y-4">
              <dl className="space-y-2 text-sm">
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted-foreground">Order</dt>
                  <dd className="font-medium">{order.orderNumber}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="text-base font-bold">{formatINR(demoPayment.amount / 100)}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={payDemo}
                disabled={demoPaying}
                className="flex w-full items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {demoPaying && <Loader2 className="h-4 w-4 animate-spin" />}
                Pay {formatINR(demoPayment.amount / 100)}
              </button>
              <button
                type="button"
                onClick={() => closeDemoDialog(true)}
                className="w-full text-center text-xs uppercase tracking-[0.2em] text-muted-foreground underline-offset-4 transition-colors hover:text-destructive hover:underline"
              >
                Cancel payment
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
