import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, Package, Mail, Phone, Sparkles, Truck, ArrowRight } from 'lucide-react'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/types'
import { OrderStatusBadge, PaymentBadge, OrderTimeline } from '@/components/site/order-status'
import { PayNowButton } from '@/components/site/pay-now'

export const dynamic = 'force-dynamic'

export default async function ThankYouPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params
  const order = await db.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })
  if (!order) notFound()

  const addr = JSON.parse(order.shippingAddress || '{}')
  const needsPayment = order.paymentMethod === 'RAZORPAY' && order.paymentStatus !== 'PAID' && order.status !== 'CANCELLED'
  const paid = order.paymentStatus === 'PAID'

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
      {/* confirmation band */}
      <div className="border border-gold/40 bg-accent/20 px-6 py-10 text-center sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/15">
          <CheckCircle2 className="h-7 w-7 text-gold-dark" />
        </span>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl">
          {needsPayment ? 'Order received — payment pending' : 'Thankyou! Your order is confirmed'}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {paid || order.paymentMethod === 'COD'
            ? 'A confirmation email with every detail is on its way to'
            : 'Once payment completes, a confirmation email will be sent to'}{' '}
          <span className="font-medium text-ink">{order.email}</span>
        </p>
        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3">
          <span className="border border-border bg-card px-4 py-2 text-sm"><span className="text-muted-foreground">Order </span><span className="font-mono font-semibold">{order.orderNumber}</span></span>
          <OrderStatusBadge status={order.status} />
          <PaymentBadge paymentStatus={order.paymentStatus} paymentMethod={order.paymentMethod} />
        </div>
      </div>

      {/* pay now */}
      {needsPayment && (
        <div className="mt-8 border border-gold/50 bg-ivory p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <div className="font-medium">Complete your payment to begin crafting</div>
              <div className="mt-1 text-muted-foreground">Our karigars start once payment is received.</div>
            </div>
            <div className="w-full sm:w-72">
              <PayNowButton orderNumber={order.orderNumber} total={order.total} />
            </div>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr,340px]">
        {/* items + summary */}
        <div className="space-y-8">
          <section className="border border-border/70 bg-card p-6">
            <h2 className="font-display text-xl">Your Pieces</h2>
            <ul className="mt-4 divide-y divide-border/60">
              {order.items.map(item => (
                <li key={item.id} className="flex gap-4 py-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt={item.name} className="h-24 w-[68px] object-cover" />
                  <div className="flex-1">
                    <Link href={`/product/${item.slug}`} className="font-display text-sm hover:text-gold-dark">{item.name}</Link>
                    <div className="mt-0.5 text-xs text-muted-foreground">{item.size ? `Size ${item.size} · ` : ''}Qty {item.qty}</div>
                  </div>
                  <div className="text-sm">{formatINR(item.price * item.qty)}</div>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2.5 border-t border-border/70 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
              {order.discount > 0 && (
                <div className="flex justify-between text-gold-dark"><dt>Coupon {order.couponCode}</dt><dd>-{formatINR(order.discount)}</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-muted-foreground">Shipping</dt><dd>{order.shippingFee === 0 ? 'Complimentary' : formatINR(order.shippingFee)}</dd></div>
              <div className="flex justify-between border-t border-border/70 pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display text-xl">{formatINR(order.total)}</dd></div>
              <div className="flex justify-between text-xs text-muted-foreground"><dt>Payment</dt><dd>{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay (Online)'}</dd></div>
            </dl>
          </section>

          <section className="border border-border/70 bg-card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl"><Truck className="h-5 w-5 text-gold" /> Delivering To</h2>
            <div className="mt-4 text-sm leading-7 text-muted-foreground">
              <span className="font-medium text-ink">{addr.fullName}</span> · {addr.phone}<br />
              {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
              {addr.city}, {addr.state} — {addr.pincode}
              {order.trackingNumber && <><br /><span className="text-ink">Tracking: <span className="font-mono">{order.trackingNumber}</span></span></>}
            </div>
          </section>
        </div>

        {/* timeline + whats next */}
        <div className="space-y-8">
          <section className="border border-border/70 bg-card p-6">
            <h2 className="font-display text-xl">Order Journey</h2>
            <div className="mt-4"><OrderTimeline events={order.events.map(e => ({ id: e.id, status: e.status, note: e.note, createdAt: e.createdAt.toISOString() }))} /></div>
          </section>

          <section className="border border-border/70 bg-ivory p-6">
            <h2 className="font-display text-lg">What happens next?</h2>
            <ol className="mt-4 space-y-4 text-sm text-muted-foreground">
              <li className="flex gap-3"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> <span><span className="font-medium text-ink">Sizing call</span> — our stylist will WhatsApp you within 24 hours to confirm measurements.</span></li>
              <li className="flex gap-3"><Package className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> <span><span className="font-medium text-ink">Crafting</span> — your piece is hand-finished and quality-checked (5–7 days).</span></li>
              <li className="flex gap-3"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> <span><span className="font-medium text-ink">Insured shipping</span> — dispatched with live tracking to your doorstep.</span></li>
            </ol>
            <div className="mt-6 border-t border-border/70 pt-4 text-xs text-muted-foreground">
              Questions? <Mail className="inline h-3.5 w-3.5 text-gold" /> info@srivrinda.com · <Phone className="inline h-3.5 w-3.5 text-gold" /> +91 8800243787
            </div>
          </section>

          <Link href="/shop" className="flex items-center justify-center gap-2 bg-ink py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold">
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
