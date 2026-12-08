'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CreditCard, Banknote, MapPin, Tag, Loader2, ShieldCheck, Plus, Trash2, CheckCircle2 } from 'lucide-react'
import { useCart, useSession } from '@/components/site/providers'
import { formatINR } from '@/lib/types'
import { toast } from '@/hooks/use-toast'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface AddressDTO {
  id: string; label: string; fullName: string; phone: string
  line1: string; line2: string | null; city: string; state: string; pincode: string; isDefault: boolean
}

interface PaymentInit {
  razorpayOrderId: string; amount: number; currency: string
  keyId: string; demo: boolean
  prefill: { name: string; email: string; contact: string }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { summary, loading, refresh } = useCart()
  const { user } = useSession()

  const [addresses, setAddresses] = useState<AddressDTO[]>([])
  const [addressId, setAddressId] = useState<string>('')
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [email, setEmail] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY')

  const [form, setForm] = useState({ fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' })

  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null)
  const [couponBusy, setCouponBusy] = useState(false)

  const [placing, setPlacing] = useState(false)
  const [payment, setPayment] = useState<{ init: PaymentInit; orderNumber: string; total: number } | null>(null)
  const [paying, setPaying] = useState(false)
  const [payDone, setPayDone] = useState(false)

  // load addresses + prefill
  useEffect(() => {
    if (!user) return
    setEmail(e => e || user.email)
    fetch('/api/addresses')
      .then(r => (r.ok ? r.json() : { addresses: [] }))
      .then(d => {
        setAddresses(d.addresses ?? [])
        const def = (d.addresses ?? []).find((a: AddressDTO) => a.isDefault) ?? d.addresses?.[0]
        if (def) {
          setAddressId(def.id)
          setForm(f => ({ ...f, fullName: def.fullName, phone: def.phone }))
        }
      })
      .catch(() => {})
  }, [user])

  // re-validate coupon from cart page
  useEffect(() => {
    const stored = sessionStorage.getItem('sv_coupon')
    if (stored && summary.subtotal > 0 && !applied) validateCoupon(stored, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary.subtotal > 0])

  const validateCoupon = async (code: string, silent = false) => {
    if (!code.trim()) return
    setCouponBusy(true)
    try {
      const res = await fetch('/api/coupon', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: summary.subtotal }),
      })
      const data = await res.json()
      if (!res.ok) {
        sessionStorage.removeItem('sv_coupon')
        setApplied(null)
        if (!silent) toast({ title: 'Coupon issue', description: data.error, variant: 'destructive' })
        return
      }
      setApplied({ code: data.code, discount: data.discount })
      sessionStorage.setItem('sv_coupon', data.code)
      if (!silent) toast({ title: `Coupon ${data.code} applied`, description: `You saved ${formatINR(data.discount)}` })
    } finally {
      setCouponBusy(false)
    }
  }

  const discount = applied?.discount ?? 0
  const shipping = summary.subtotal - discount >= summary.freeShippingAbove ? 0 : summary.flatShipping
  const total = summary.subtotal - discount + shipping

  const useNewAddress = showNewAddress || addresses.length === 0
  const addressValid = useMemo(() => {
    if (!useNewAddress) return !!addressId
    return form.fullName.trim() && form.phone.trim() && form.line1.trim() && form.city.trim() && form.state.trim() && /^\d{6}$/.test(form.pincode)
  }, [useNewAddress, addressId, form])

  const placeOrder = async () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      toast({ title: 'Email required', description: 'We need a valid email to send order updates.', variant: 'destructive' })
      return
    }
    if (!addressValid) {
      toast({ title: 'Delivery address', description: 'Please complete your delivery address (6-digit PIN).', variant: 'destructive' })
      return
    }
    setPlacing(true)
    try {
      const body: Record<string, unknown> = {
        paymentMethod,
        couponCode: applied?.code,
        email,
      }
      if (useNewAddress) {
        body.shippingAddress = {
          fullName: form.fullName, phone: form.phone, line1: form.line1, line2: form.line2,
          city: form.city, state: form.state, pincode: form.pincode,
        }
      } else {
        body.addressId = addressId
      }
      const res = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Order failed', description: data.error ?? 'Please try again.', variant: 'destructive' })
        return
      }
      // COD → straight to thank you
      if (!data.payment) {
        router.push(`/thankyou/${data.order.orderNumber}`)
        return
      }
      // Online payment → init Razorpay (or demo) flow
      setPayment({ init: data.payment, orderNumber: data.order.orderNumber, total: data.order.total })
    } catch {
      toast({ title: 'Network error', description: 'Please try again.', variant: 'destructive' })
    } finally {
      setPlacing(false)
    }
  }

  // ---- Razorpay execution (demo or real) ----
  const completePayment = async (paymentId: string, signature: string, rzpOrderId: string) => {
    setPaying(true)
    try {
      const res = await fetch('/api/payment/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: payment!.orderNumber,
          razorpay_order_id: rzpOrderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Payment failed', description: data.error, variant: 'destructive' })
        return
      }
      setPayDone(true)
      sessionStorage.removeItem('sv_coupon')
      await refresh()
      toast({ title: 'Payment received', description: 'Your order is confirmed.' })
      setTimeout(() => router.push(`/thankyou/${payment!.orderNumber}`), 900)
    } finally {
      setPaying(false)
    }
  }

  const runPayment = async () => {
    const init = payment!.init
    if (init.demo) return // demo handled by dialog buttons
    // real razorpay
    await loadRazorpayScript()
    const rzp = new (window as any).Razorpay({
      key: init.keyId,
      amount: init.amount,
      currency: init.currency,
      name: 'Sri Vrinda',
      description: `Order ${payment!.orderNumber}`,
      order_id: init.razorpayOrderId,
      prefill: init.prefill,
      theme: { color: '#b08d57' },
      handler: (resp: any) => {
        completePayment(resp.razorpay_payment_id, resp.razorpay_signature, resp.razorpay_order_id)
      },
      modal: { ondismiss: () => reportFailed() },
    })
    rzp.open()
  }

  const reportFailed = async () => {
    await fetch('/api/payment/failed', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: payment?.orderNumber, reason: 'Cancelled by user' }),
    }).catch(() => {})
    setPayment(null)
    toast({ title: 'Payment cancelled', description: 'Your order is saved — complete payment from your order page.' })
  }

  useEffect(() => { if (payment && !payment.init.demo) runPayment() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [payment])

  function loadRazorpayScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).Razorpay) return resolve()
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => resolve()
      s.onerror = reject
      document.body.appendChild(s)
    })
  }

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16"><div className="h-64 animate-pulse bg-muted/60" /></div>
  }

  if (summary.items.length === 0 && !payment) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">Your bag is empty</h1>
        <p className="mt-3 text-sm text-muted-foreground">Add a piece to your bag before proceeding to checkout.</p>
        <Link href="/shop" className="mt-8 inline-block bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white hover:bg-gold">Shop Collections</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center">
        <h1 className="font-display text-3xl sm:text-4xl">Checkout</h1>
        <p className="mt-2 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-gold" /> Secure · Insured delivery · Easy returns
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr,400px]">
        <div className="space-y-8">
          {/* ---------- address ---------- */}
          <section className="border border-border/70 bg-card p-6 sm:p-8">
            <h2 className="flex items-center gap-3 font-display text-xl"><MapPin className="h-5 w-5 text-gold" /> Delivery Details</h2>

            <div className="mt-5">
              <Label htmlFor="co-email">Email (for order updates) *</Label>
              <Input id="co-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1.5 max-w-md" />
            </div>

            {!user && (
              <p className="mt-3 text-xs text-muted-foreground">
                Have an account? <Link href="/login?next=/checkout" className="text-gold-dark underline underline-offset-2">Sign in</Link> for saved addresses & order history.
              </p>
            )}

            {addresses.length > 0 && !showNewAddress ? (
              <div className="mt-6 space-y-3">
                {addresses.map(a => (
                  <label key={a.id} className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${addressId === a.id ? 'border-gold bg-accent/30' : 'border-border hover:bg-accent/20'}`}>
                    <input type="radio" name="co-address" checked={addressId === a.id} onChange={() => { setAddressId(a.id); setForm(f => ({ ...f, fullName: a.fullName, phone: a.phone })) }} className="mt-1 accent-[#b08d57]" />
                    <div className="text-sm">
                      <span className="font-medium">{a.fullName}</span>
                      {a.isDefault && <span className="ml-2 border border-gold/50 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-gold-dark">Default</span>}
                      <span className="ml-2 text-muted-foreground">{a.label}</span>
                      <div className="mt-1 text-muted-foreground">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.pincode}</div>
                      <div className="mt-0.5 text-muted-foreground">{a.phone}</div>
                    </div>
                  </label>
                ))}
                <button onClick={() => setShowNewAddress(true)} className="flex items-center gap-2 border border-dashed border-border px-4 py-3 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:border-gold hover:text-gold-dark">
                  <Plus className="h-4 w-4" /> Deliver to a new address
                </button>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {(addresses.length > 0) && (
                  <button onClick={() => setShowNewAddress(false)} className="flex items-center gap-2 border border-dashed border-border px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:border-gold hover:text-gold-dark sm:col-span-2">
                    <Trash2 className="h-3.5 w-3.5" /> Use saved address instead
                  </button>
                )}
                <div>
                  <Label htmlFor="f-name">Full name *</Label>
                  <Input id="f-name" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="f-phone">Phone *</Label>
                  <Input id="f-phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="mt-1.5" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="f-line1">Address line 1 *</Label>
                  <Input id="f-line1" value={form.line1} onChange={e => setForm({ ...form, line1: e.target.value })} className="mt-1.5" placeholder="House / flat / street" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="f-line2">Address line 2</Label>
                  <Input id="f-line2" value={form.line2} onChange={e => setForm({ ...form, line2: e.target.value })} className="mt-1.5" placeholder="Landmark (optional)" />
                </div>
                <div>
                  <Label htmlFor="f-city">City *</Label>
                  <Input id="f-city" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="f-state">State *</Label>
                  <Input id="f-state" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="f-pin">PIN code *</Label>
                  <Input id="f-pin" inputMode="numeric" maxLength={6} value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') }) } className="mt-1.5" />
                </div>
              </div>
            )}
          </section>

          {/* ---------- payment method ---------- */}
          <section className="border border-border/70 bg-card p-6 sm:p-8">
            <h2 className="font-display text-xl">Payment Method</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${paymentMethod === 'RAZORPAY' ? 'border-gold bg-accent/30' : 'border-border hover:bg-accent/20'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="mt-1 accent-[#b08d57]" />
                <div>
                  <span className="flex items-center gap-2 text-sm font-medium"><CreditCard className="h-4 w-4 text-gold-dark" /> Pay Online · Razorpay</span>
                  <p className="mt-1 text-xs text-muted-foreground">UPI, Cards, Net Banking & Wallets — instant confirmation</p>
                </div>
              </label>
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${paymentMethod === 'COD' ? 'border-gold bg-accent/30' : 'border-border hover:bg-accent/20'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-1 accent-[#b08d57]" />
                <div>
                  <span className="flex items-center gap-2 text-sm font-medium"><Banknote className="h-4 w-4 text-gold-dark" /> Cash on Delivery</span>
                  <p className="mt-1 text-xs text-muted-foreground">Pay when your couture arrives at your doorstep</p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* ---------- summary ---------- */}
        <aside className="lg:sticky lg:top-28 self-start space-y-6">
          <div className="border border-border/70 bg-card p-6">
            <h2 className="font-display text-xl">Your Order</h2>
            <ul className="mt-4 max-h-72 space-y-4 overflow-y-auto scrollbar-thin pr-1">
              {summary.items.map(item => (
                <li key={item.id} className="flex gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.product.images[0]} alt={item.product.name} className="h-20 w-[60px] object-cover" />
                  <div className="flex-1 text-sm">
                    <div className="line-clamp-1 font-medium">{item.product.name}</div>
                    <div className="text-xs text-muted-foreground">{item.size ? `Size ${item.size} · ` : ''}Qty {item.qty}</div>
                  </div>
                  <div className="text-sm">{formatINR(item.product.price * item.qty)}</div>
                </li>
              ))}
            </ul>

            {/* coupon */}
            <div className="mt-5">
              {applied ? (
                <div className="flex items-center justify-between border border-gold/40 bg-accent/30 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm"><Tag className="h-4 w-4 text-gold-dark" /> {applied.code}</span>
                  <button onClick={() => { setApplied(null); sessionStorage.removeItem('sv_coupon') }} className="text-xs uppercase tracking-widest text-muted-foreground hover:text-destructive">Remove</button>
                </div>
              ) : (
                <div className="flex">
                  <input value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code" className="flex-1 border border-border px-4 py-2.5 text-sm outline-none focus:border-gold" />
                  <button disabled={couponBusy || !coupon.trim()} onClick={() => validateCoupon(coupon)} className="bg-ink px-4 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-gold disabled:opacity-50">
                    {couponBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                  </button>
                </div>
              )}
            </div>

            <dl className="mt-6 space-y-3 border-t border-border/70 pt-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatINR(summary.subtotal)}</dd></div>
              {applied && <div className="flex justify-between text-gold-dark"><dt>Coupon ({applied.code})</dt><dd>-{formatINR(applied.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted-foreground">Shipping</dt><dd>{shipping === 0 ? <span className="text-gold-dark">Complimentary</span> : formatINR(shipping)}</dd></div>
              <div className="flex justify-between border-t border-border/70 pt-4 text-base font-semibold">
                <dt>Total {paymentMethod === 'COD' ? '(Pay on delivery)' : ''}</dt>
                <dd className="font-display text-xl">{formatINR(total)}</dd>
              </div>
            </dl>

            <button
              onClick={placeOrder}
              disabled={placing || !!payment}
              className="mt-6 flex w-full items-center justify-center gap-2 bg-ink py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:opacity-60"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" />}
              {placing ? 'Placing order…' : paymentMethod === 'COD' ? 'Place Order' : `Pay ${formatINR(total)}`}
            </button>
            <p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">
              By placing this order you agree to our <Link href="/policies/terms" className="underline underline-offset-2">Terms</Link> & <Link href="/policies/privacy" className="underline underline-offset-2">Privacy Policy</Link>.
            </p>
          </div>

          <div className="border border-border/70 bg-accent/20 p-5 text-xs leading-6 text-muted-foreground">
            <div className="flex items-center gap-2 font-medium text-ink"><ShieldCheck className="h-4 w-4 text-gold" /> The Sri Vrinda Promise</div>
            <p className="mt-2">Bespoke sizing on every silhouette · 7-day returns · Dispatch within 5–7 days · Insured shipping on all orders.</p>
          </div>
        </aside>
      </div>

      {/* ---------- demo payment dialog ---------- */}
      <Dialog open={!!payment && payment.init.demo} onOpenChange={(o) => { if (!o && !payDone && !paying) reportFailed() }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Complete Payment</DialogTitle>
            <DialogDescription>
              Razorpay is in <span className="font-medium text-gold-dark">demo mode</span> — no real money is charged. Add your Razorpay keys in env to go live.
            </DialogDescription>
          </DialogHeader>
          {payment && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border border-border bg-accent/30 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Order {payment.orderNumber}</span>
                <span className="font-display text-xl">{formatINR(payment.total)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="border border-border p-2">UPI</span>
                <span className="border border-border p-2">Cards</span>
                <span className="border border-border p-2">NetBanking</span>
              </div>
              <button
                onClick={() => completePayment('pay_demo_' + Date.now(), 'demo', payment.init.razorpayOrderId)}
                disabled={paying || payDone}
                className="flex w-full items-center justify-center gap-2 bg-gold py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold-dark disabled:opacity-60"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : payDone ? <CheckCircle2 className="h-4 w-4" /> : null}
                {payDone ? 'Payment Successful' : `Pay ${formatINR(payment.total)}`}
              </button>
              <button onClick={reportFailed} disabled={paying || payDone} className="w-full text-center text-xs uppercase tracking-widest text-muted-foreground hover:text-destructive disabled:opacity-50">
                Cancel payment
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
