'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AtSign,
  Download,
  IndianRupee,
  Mail,
  Package,
  Plus,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatINR } from '@/lib/types'
import { OrderStatusBadge, PaymentBadge } from '@/components/site/order-status'
import { Skeleton } from '@/components/ui/skeleton'

interface AdminStats {
  revenue: number
  avgOrderValue: number
  totalOrders: number
  statusCounts: Record<string, number>
  totalCustomers: number
  totalProducts: number
  lowStock: {
    id: string
    name: string
    slug: string
    stock: number
    images: string[]
    category: string
  }[]
  pendingReviews: number
  unreadMessages: number
  subscribers: number
  recentOrders: {
    id: string
    orderNumber: string
    customerName: string
    email: string
    status: string
    paymentStatus: string
    total: number
    itemCount: number
    createdAt: string
  }[]
  topProducts: {
    id: string
    name: string
    slug: string
    sold: number
    price: number
    images: string[]
    category: string
  }[]
  daily: { date: string; revenue: number; orders: number }[]
}

const STATUS_ORDER = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: LucideIcon
  label: string
  value: string
  sub?: string
}) {
  return (
    <div className="border border-border/70 bg-card p-6">
      <div className="flex items-start justify-between">
        <span className="flex h-10 w-10 items-center justify-center bg-accent text-gold-dark">
          <Icon className="h-5 w-5" />
        </span>
        {sub ? <span className="pt-1 text-[11px] text-muted-foreground">{sub}</span> : null}
      </div>
      <p className="mt-4 font-display text-2xl text-ink">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-[380px] lg:col-span-2" />
        <Skeleton className="h-[380px]" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [me, setMe] = useState<{ name: string | null; permissions: string[] } | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/admin/stats')
      .then(async (res) => {
        if (!alive) return
        if (res.status === 403) {
          setForbidden(true)
          return
        }
        const data: AdminStats = await res.json()
        setStats(data)
      })
      .catch((e) => {
        console.error('Failed to load dashboard stats', e)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    fetch('/api/auth/me')
      .then(async (res) => {
        const data = await res.json()
        if (alive && data.user) setMe({ name: data.user.name, permissions: data.user.permissions ?? [] })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  if (loading) return <DashboardSkeleton />

  if (forbidden) {
    return (
      <div className="mx-auto max-w-md border border-border/70 bg-card p-10 text-center">
        <p className="font-display text-2xl">Access denied</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account does not have permission to view the dashboard. Ask a full-access admin to grant you
          access.
        </p>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="mx-auto max-w-md border border-border/70 bg-card p-10 text-center">
        <p className="font-display text-2xl">Dashboard unavailable</p>
        <p className="mt-2 text-sm text-muted-foreground">Could not load store metrics. Please refresh.</p>
      </div>
    )
  }

  const can = (perm: string) =>
    me && (me.permissions.includes('full') || me.permissions.includes(perm))
  const firstName = (me?.name ?? '').trim().split(/\s+/)[0] ?? ''
  const chartData = stats.daily.map((d) => ({ ...d, label: format(new Date(d.date), 'dd MMM') }))
  const maxDailyRevenue = Math.max(
    ...stats.daily.map((d) => d.revenue),
    1,
  )

  return (
    <div className="space-y-8">
      {/* ---------- header ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back{firstName ? `, ${firstName}` : ''}.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {can('products') && (
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-2 bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </Link>
          )}
          <a
            href="/api/download/source"
            className="inline-flex items-center gap-2 border border-ink/25 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
          >
            <Download className="h-4 w-4" />
            Download Source
          </a>
        </div>
      </div>

      {/* ---------- KPI row ---------- */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {can('orders') && <StatCard icon={IndianRupee} label="Revenue" value={formatINR(stats.revenue)} sub="+ lifetime" />}
        {can('orders') && <StatCard icon={Package} label="Orders" value={String(stats.totalOrders)} sub="all time" />}
        {can('customers') && <StatCard icon={Users} label="Customers" value={String(stats.totalCustomers)} />}
        {can('orders') && <StatCard icon={TrendingUp} label="Avg Order Value" value={formatINR(stats.avgOrderValue)} />}
        {can('products') && !can('orders') && <StatCard icon={Package} label="Products" value={String(stats.totalProducts)} sub="in catalogue" />}
      </div>

      {/* ---------- subtle notification chips ---------- */}
      <div className="flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-2 border border-border/70 bg-card px-3 py-1.5 text-xs text-muted-foreground">
          <Star className="h-3.5 w-3.5 text-gold-dark" />
          {stats.pendingReviews} review{stats.pendingReviews === 1 ? '' : 's'} awaiting moderation
        </span>
        <span className="inline-flex items-center gap-2 border border-border/70 bg-card px-3 py-1.5 text-xs text-muted-foreground">
          <Mail className="h-3.5 w-3.5 text-gold-dark" />
          {stats.unreadMessages} unread message{stats.unreadMessages === 1 ? '' : 's'}
        </span>
        <span className="inline-flex items-center gap-2 border border-border/70 bg-card px-3 py-1.5 text-xs text-muted-foreground">
          <AtSign className="h-3.5 w-3.5 text-gold-dark" />
          {stats.subscribers} newsletter subscriber{stats.subscribers === 1 ? '' : 's'}
        </span>
      </div>

      {/* ---------- chart + status ---------- */}
      {can('orders') && (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="border border-border/70 bg-card p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="font-display text-lg">Revenue</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Last 14 days</p>
            </div>
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              {formatINR(stats.daily.reduce((s, d) => s + d.revenue, 0))} · 14d
            </span>
          </div>
          <div className="mt-6 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray={3} vertical={false} stroke="#e8e2d5" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#8a8378' }}
                  tickMargin={8}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: '#8a8378' }}
                  domain={[0, maxDailyRevenue]}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  cursor={{ stroke: '#b08d57', strokeWidth: 1 }}
                  formatter={(value: unknown) => [formatINR(Number(value)), 'Revenue']}
                  labelFormatter={(_, payload) =>
                    payload && payload[0]?.payload?.date
                      ? format(new Date(payload[0].payload.date), 'dd MMM yyyy')
                      : ''
                  }
                  contentStyle={{
                    border: '1px solid #e8e2d5',
                    borderRadius: 4,
                    background: '#ffffff',
                    fontSize: 12,
                    color: '#161311',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#92703c"
                  strokeWidth={2}
                  fill="#b08d57"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Orders by Status</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Across all time</p>
          <ul className="mt-5 space-y-3.5">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center justify-between gap-3">
                <OrderStatusBadge status={status} />
                <span className="text-sm font-bold tabular-nums">{stats.statusCounts[status] ?? 0}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      )}

      {/* ---------- recent orders ---------- */}
      {can('orders') && (
      <div className="border border-border/70 bg-card">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
          <div>
            <h2 className="font-display text-lg">Recent Orders</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Latest {stats.recentOrders.length} orders</p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-dark transition-colors hover:text-gold"
          >
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/70 text-left">
                {['Order', 'Customer', 'Items', 'Total', 'Status', 'Payment', 'Placed'].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => router.push(`/admin/orders/${o.id}`)}
                  className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-accent/30"
                >
                  <td className="whitespace-nowrap px-6 py-3.5 font-medium">{o.orderNumber}</td>
                  <td className="whitespace-nowrap px-6 py-3.5">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-xs text-muted-foreground">{o.email}</p>
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-muted-foreground">{o.itemCount}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 font-medium">{formatINR(o.total)}</td>
                  <td className="px-6 py-3.5">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="px-6 py-3.5">
                    <PaymentBadge paymentStatus={o.paymentStatus} />
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-xs text-muted-foreground">
                    {format(new Date(o.createdAt), 'dd MMM yy')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* ---------- low stock + top products ---------- */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-border/70 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">Low Stock</h2>
            {can('products') && (
              <Link
                href="/admin/products?status=lowstock"
                className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-dark transition-colors hover:text-gold"
              >
                Manage →
              </Link>
            )}
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">All products are comfortably stocked.</p>
          ) : (
            <ul className="mt-5 divide-y divide-border/50">
              {stats.lowStock.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="flex items-center gap-4 py-3 transition-colors hover:bg-accent/30"
                  >
                    {p.images?.[0] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="h-14 w-11 shrink-0 border border-border/70 object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-11 shrink-0 items-center justify-center border border-border/70 bg-muted text-xs text-muted-foreground">
                        —
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.category}</p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-semibold ${
                        p.stock <= 2 ? 'text-destructive' : 'text-amber-600'
                      }`}
                    >
                      {p.stock} left
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Top Products</h2>
          {stats.topProducts.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No products to rank yet.</p>
          ) : (
            <ol className="mt-5 divide-y divide-border/50">
              {stats.topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-4 py-3">
                  <span className="w-6 shrink-0 font-display text-lg text-gold-dark">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.category} · {formatINR(p.price)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-gold-dark">{p.sold} sold</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  )
}
