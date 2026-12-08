'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Loader2, CheckCircle2 } from 'lucide-react'
import { formatINR } from '@/lib/types'
import { toast } from '@/hooks/use-toast'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

interface PaymentInit {
  razorpayOrderId: string; amount: number; currency: string
  keyId: string; demo: boolean
  prefill: { name: string; email: string; contact: string }
}

export function PayNowButton({ orderNumber, total }: { orderNumber: string; total: number }) {
  const router = useRouter()
  const [init, setInit] = useState<PaymentInit | null>(null)
  const [busy, setBusy] = useState(false)
  const [paying, setPaying] = useState(false)
  const [done, setDone] = useState(false)

  const startPayment = async () => {
    setBusy(true)
    try {
      const res = await fetch(`/api/orders/${orderNumber}/pay`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Payment error', description: data.error, variant: 'destructive' })
        return
      }
      if (data.payment.demo) {
        setInit(data.payment)
        return
      }
      await loadRazorpayScript()
      new (window as any).Razorpay({
        key: data.payment.keyId,
        amount: data.payment.amount,
        currency: data.payment.currency,
        name: 'Sri Vrinda',
        description: `Order ${orderNumber}`,
        order_id: data.payment.razorpayOrderId,
        prefill: data.payment.prefill,
        theme: { color: '#b08d57' },
        handler: (resp: any) => verify(resp.razorpay_payment_id, resp.razorpay_signature, resp.razorpay_order_id),
        modal: { ondismiss: () => toast({ title: 'Payment cancelled', description: 'Your order is saved — you can pay again anytime.' }) },
      }).open()
    } finally {
      setBusy(false)
    }
  }

  const verify = async (paymentId: string, signature: string, rzpOrderId: string) => {
    setPaying(true)
    try {
      const res = await fetch('/api/payment/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, razorpay_order_id: rzpOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Payment failed', description: data.error, variant: 'destructive' })
        return
      }
      setDone(true)
      setInit(null)
      toast({ title: 'Payment received', description: 'Order confirmed.' })
      router.refresh()
      setTimeout(() => window.location.reload(), 700)
    } finally {
      setPaying(false)
    }
  }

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

  return (
    <>
      <button
        onClick={startPayment}
        disabled={busy || done}
        className="flex w-full items-center justify-center gap-2 bg-gold py-3.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold-dark disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : done ? <CheckCircle2 className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
        {done ? 'Paid' : `Complete Payment · ${formatINR(total)}`}
      </button>

      <Dialog open={!!init} onOpenChange={(o) => { if (!o && !paying) { setInit(null); toast({ title: 'Payment cancelled', description: 'Your order is saved.' }) } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Complete Payment</DialogTitle>
            <DialogDescription>
              Razorpay demo mode — no real money is charged. Configure RAZORPAY_KEY_ID &amp; RAZORPAY_KEY_SECRET env vars to accept live payments.
            </DialogDescription>
          </DialogHeader>
          {init && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border border-border bg-accent/30 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Order {orderNumber}</span>
                <span className="font-display text-xl">{formatINR(total)}</span>
              </div>
              <button
                onClick={() => verify('pay_demo_' + Date.now(), 'demo', init.razorpayOrderId)}
                disabled={paying}
                className="flex w-full items-center justify-center gap-2 bg-gold py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white hover:bg-gold-dark disabled:opacity-60"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Pay {formatINR(total)}
              </button>
              <button onClick={() => { setInit(null); toast({ title: 'Payment cancelled', description: 'Your order is saved — you can pay again anytime.' }) }} disabled={paying} className="w-full text-center text-xs uppercase tracking-widest text-muted-foreground hover:text-destructive">
                Cancel payment
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
