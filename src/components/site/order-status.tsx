import { CheckCircle2, Clock, Package, Truck, XCircle, Sparkles, CreditCard, AlertCircle, RotateCcw } from 'lucide-react'

const STATUS_STYLE: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  PENDING: { label: 'Payment Pending', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  CONFIRMED: { label: 'Confirmed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  PROCESSING: { label: 'In Process', className: 'bg-violet-50 text-violet-700 border-violet-200', icon: Sparkles },
  SHIPPED: { label: 'Shipped', className: 'bg-sky-50 text-sky-700 border-sky-200', icon: Truck },
  DELIVERED: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 },
  CANCELLED: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
}

export function OrderStatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? { label: status, className: 'bg-muted text-muted-foreground border-border', icon: Clock }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${s.className}`}>
      <s.icon className="h-3 w-3" /> {s.label}
    </span>
  )
}

export function PaymentBadge({ paymentStatus, paymentMethod }: { paymentStatus: string; paymentMethod?: string }) {
  const map: Record<string, { label: string; className: string; icon: typeof CreditCard }> = {
    PENDING: { label: paymentMethod === 'COD' ? 'Pay on Delivery' : 'Payment Pending', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
    PAID: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    FAILED: { label: 'Payment Failed', className: 'bg-rose-50 text-rose-700 border-rose-200', icon: AlertCircle },
    REFUNDED: { label: 'Refunded', className: 'bg-rose-50 text-rose-700 border-rose-200', icon: RotateCcw },
  }
  const s = map[paymentStatus] ?? { label: paymentStatus, className: 'bg-muted text-muted-foreground border-border', icon: CreditCard }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${s.className}`}>
      <s.icon className="h-3 w-3" /> {s.label}
    </span>
  )
}

const FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const

export function OrderTimeline({ events }: { events: { id: string; status: string; note: string | null; createdAt: string }[] }) {
  if (!events?.length) return null
  const sorted = [...events].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  const currentFlowIndex = (() => {
    const last = sorted[sorted.length - 1]
    if (last.status === 'CANCELLED') return -2
    let idx = 0
    for (const e of sorted) {
      const i = FLOW.indexOf(e.status as any)
      if (i > idx) idx = i
    }
    return idx
  })()

  return (
    <div className="space-y-0">
      {/* progress rail on top (for non-cancelled) */}
      {currentFlowIndex >= 0 && (
        <div className="mb-8">
          <div className="flex items-center">
            {FLOW.map((st, i) => (
              <div key={st} className="flex items-center flex-1 last:flex-none">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                  i <= currentFlowIndex ? 'border-gold bg-gold text-white' : 'border-border bg-card text-border'
                }`}>
                  {i <= currentFlowIndex ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                </span>
                <span className={`ml-2 hidden sm:block text-[10px] uppercase tracking-[0.15em] ${i <= currentFlowIndex ? 'text-gold-dark' : 'text-muted-foreground'}`}>
                  {st === 'PENDING' ? 'Placed' : st[0] + st.slice(1).toLowerCase()}
                </span>
                {i < FLOW.length - 1 && <span className={`mx-3 h-px flex-1 ${i < currentFlowIndex ? 'bg-gold' : 'bg-border'}`} />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* event log */}
      <ol className="relative border-l border-border/70 ml-2 space-y-6">
        {sorted.map((e, i) => (
          <li key={e.id} className="ml-6">
            <span className={`absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full border-2 border-card ${
              i === sorted.length - 1 ? 'bg-gold' : 'bg-border'
            }`} />
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-xs font-semibold uppercase tracking-[0.15em]">{e.status}</span>
              <span className="text-xs text-muted-foreground">
                {new Date(e.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
              </span>
            </div>
            {e.note && <p className="mt-0.5 text-sm text-muted-foreground">{e.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
