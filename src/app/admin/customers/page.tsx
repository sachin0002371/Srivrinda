'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Search, Users } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatINR } from '@/lib/types'

interface CustomerDTO {
  id: string
  name: string | null
  email: string
  phone: string | null
  createdAt: string
  orderCount: number
  reviewCount: number
  lifetimeValue: number
  lastOrderAt: string | null
}

function initialsOf(name: string | null, email: string): string {
  const source = name?.trim() || email
  const parts = source.split(/\s+/).filter(Boolean)
  const letters = parts.map((p) => p[0] ?? '').join('')
  return (letters || 'S').slice(0, 2).toUpperCase()
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminCustomersPage() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [customers, setCustomers] = useState<CustomerDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (search) params.set('search', search)
        const res = await fetch(`/api/admin/customers?${params.toString()}`)
        const data = (await res.json()) as { customers: CustomerDTO[]; error?: string }
        if (!res.ok) throw new Error(data.error || 'Failed to load customers')
        if (!cancelled) {
          setCustomers(data.customers)
          setError(null)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load customers')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [search])

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Customers</h1>
            <p className="mt-1 text-sm text-muted-foreground">Everyone who has shopped with you</p>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {loading ? 'Loading' : `${customers.length} ${customers.length === 1 ? 'customer' : 'customers'}`}
          </p>
        </div>
      </header>

      {/* Search */}
      <div className="mb-5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email or phone"
            className="h-11 pl-9"
          />
        </div>
      </div>

      {/* Body */}
      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-16 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-lg">{error}</p>
        </div>
      ) : !loading && customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Users className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-lg">No customers match your search</p>
          <p className="text-sm text-muted-foreground">Try a different name, email or phone.</p>
        </div>
      ) : (
        <div className="border border-border/70 bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70 hover:bg-transparent">
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Customer</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Phone</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Orders</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Reviews</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Lifetime Value</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Joined</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Last Order</TableHead>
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
                  : customers.map((c) => (
                      <TableRow key={c.id} className="border-border/60 hover:bg-accent/30">
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-gold-dark">
                              {initialsOf(c.name, c.email)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium">{c.name ?? 'Guest'}</p>
                              <p className="text-xs text-muted-foreground">{c.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{c.phone ?? '—'}</TableCell>
                        <TableCell className="px-4 py-3">
                          <span className="inline-flex min-h-6 items-center rounded-full bg-accent px-2.5 text-xs font-semibold text-gold-dark">
                            {c.orderCount}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{c.reviewCount}</TableCell>
                        <TableCell className="px-4 py-3">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{formatINR(c.lifetimeValue)}</span>
                            {c.lifetimeValue >= 100000 && (
                              <span className="inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold-dark">
                                VIP
                              </span>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{shortDate(c.createdAt)}</TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">
                          {c.lastOrderAt ? shortDate(c.lastOrderAt) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
