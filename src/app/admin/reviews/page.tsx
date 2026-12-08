'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Star, X } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'

interface ReviewDTO {
  id: string
  name: string
  rating: number
  title: string | null
  comment: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  createdAt: string
  productName: string | null
  productSlug: string | null
}

const PRIMARY_BTN_SM =
  'inline-flex min-h-11 items-center justify-center bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50'
const REJECT_BTN_SM =
  'inline-flex min-h-11 items-center justify-center border border-destructive/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-destructive transition-colors hover:bg-destructive hover:text-white disabled:cursor-not-allowed disabled:opacity-50'

const TABS: { key: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'; label: string; empty: string }[] = [
  { key: 'PENDING', label: 'Pending', empty: 'No pending reviews — you are all caught up.' },
  { key: 'APPROVED', label: 'Approved', empty: 'No approved reviews yet.' },
  { key: 'REJECTED', label: 'Rejected', empty: 'No rejected reviews.' },
  { key: 'ALL', label: 'All', empty: 'No reviews yet — they will appear here once customers start writing.' },
]

const STATUS_CHIP: Record<string, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminReviewsPage() {
  const [tab, setTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING')
  const [reviews, setReviews] = useState<ReviewDTO[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({ PENDING: 0, APPROVED: 0, REJECTED: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actingId, setActingId] = useState<string | null>(null)

  const loadList = useCallback(async (status: string) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status !== 'ALL') params.set('status', status)
      const res = await fetch(`/api/admin/reviews?${params.toString()}`)
      const data = (await res.json()) as { reviews: ReviewDTO[]; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to load reviews')
      setReviews(data.reviews)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadCounts = useCallback(async () => {
    try {
      const statuses = ['PENDING', 'APPROVED', 'REJECTED']
      const results = await Promise.all(
        statuses.map(async (s) => {
          const res = await fetch(`/api/admin/reviews?status=${s}`)
          if (!res.ok) return [s, 0] as const
          const data = (await res.json()) as { reviews: ReviewDTO[] }
          return [s, data.reviews.length] as const
        }),
      )
      setCounts(Object.fromEntries(results))
    } catch {
      // counts are non-critical; leave previous values
    }
  }, [])

  useEffect(() => {
    void loadList(tab)
  }, [tab, loadList])

  useEffect(() => {
    void loadCounts()
  }, [loadCounts])

  const moderate = async (review: ReviewDTO, next: 'APPROVED' | 'REJECTED') => {
    setActingId(review.id)
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to update review')
      if (next === 'APPROVED') {
        toast({ title: 'Approved — now live on product page' })
      } else {
        toast({ title: 'Rejected', description: 'The review is hidden from the product page.' })
      }
      await Promise.all([loadList(tab), loadCounts()])
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setActingId(null)
    }
  }

  const activeTab = TABS.find((t) => t.key === tab)

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div>
          <h1 className="font-display text-2xl">Reviews</h1>
          <p className="mt-1 text-sm text-muted-foreground">Moderate what appears on product pages</p>
        </div>
      </header>

      {/* Filter chips */}
      <div className="scrollbar-thin -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => {
          const count = t.key === 'ALL' ? undefined : counts[t.key]
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${
                tab === t.key
                  ? 'bg-ink text-white hover:bg-gold'
                  : 'border border-border/70 bg-card text-ink hover:border-gold hover:text-gold-dark'
              }`}
            >
              {t.label}
              {count !== undefined && <span className="text-[10px] tracking-[0.1em] opacity-80">{count}</span>}
            </button>
          )
        })}
      </div>

      {/* Body */}
      {error ? (
        <div className="border border-dashed border-destructive/40 bg-card/60 px-6 py-16 text-center">
          <p className="font-display text-lg text-destructive">{error}</p>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={`sk-${i}`} className="border border-border/70 bg-card p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-11 w-32" />
              </div>
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Star className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-lg">{activeTab?.empty ?? 'No reviews'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <article key={r.id} className="border border-border/70 bg-card">
              <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < r.rating ? 'fill-gold text-gold' : 'fill-transparent text-gold-soft'}`}
                        />
                      ))}
                    </div>
                    <span
                      className={`inline-flex min-h-6 items-center rounded-full border px-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] ${
                        STATUS_CHIP[r.status] ?? 'border-border bg-muted text-muted-foreground'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  {r.title && <h3 className="font-medium">{r.title}</h3>}
                  <p className="text-sm text-muted-foreground">{r.comment}</p>
                  <p className="text-xs text-muted-foreground">
                    by {r.name} on{' '}
                    {r.productSlug ? (
                      <a
                        href={`/product/${r.productSlug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium underline-offset-2 hover:text-gold-dark hover:underline"
                      >
                        {r.productName}
                      </a>
                    ) : (
                      r.productName ?? 'a product'
                    )}{' '}
                    · {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.status !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => void moderate(r, 'APPROVED')}
                      disabled={actingId === r.id}
                      className={PRIMARY_BTN_SM}
                    >
                      <Check className="mr-1.5 h-4 w-4" /> Approve
                    </button>
                  )}
                  {r.status !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => void moderate(r, 'REJECTED')}
                      disabled={actingId === r.id}
                      className={REJECT_BTN_SM}
                    >
                      <X className="mr-1.5 h-4 w-4" /> Reject
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
