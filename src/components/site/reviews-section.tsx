'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Star } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { StarRating } from '@/components/site/product-card'
import { useSession } from '@/components/site/providers'
import { toast } from '@/hooks/use-toast'

export interface ReviewItem {
  id: string
  name: string
  rating: number
  title: string | null
  comment: string
  createdAt: string
}

interface ReviewsSectionProps {
  productId: string
  productSlug: string
  reviews: ReviewItem[]
}

export function ReviewsSection({ productId, productSlug, reviews }: ReviewsSectionProps) {
  const { user } = useSession()

  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (rating < 1) {
      toast({ title: 'Please select a rating', variant: 'destructive' })
      return
    }
    if (comment.trim().length < 10) {
      toast({
        title: 'Please share a little more',
        description: 'Tell other brides about the fit and the fabric in a few words.',
        variant: 'destructive',
      })
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
        }),
      })
      const data = await res.json().catch(() => ({ error: undefined, message: undefined }) as { error?: string; message?: string })
      if (res.ok) {
        toast({ title: data.message ?? 'Thank you for your review.' })
        setRating(0)
        setTitle('')
        setComment('')
      } else {
        toast({
          title: 'Could not submit review',
          description: data.error ?? 'Please try again.',
          variant: 'destructive',
        })
      }
    } catch (err) {
      console.error(err)
      toast({ title: 'Could not submit review', description: 'Please check your connection and try again.', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="reviews" className="mt-16 lg:mt-24">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-5">
        <h2 className="font-display text-2xl sm:text-3xl">Bride Reviews</h2>
        <div className="flex items-center gap-3">
          <StarRating rating={average} />
          <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
            {reviews.length === 0
              ? 'No reviews yet'
              : `Based on ${reviews.length} review${reviews.length === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-3">
        {/* Review list */}
        <div className="lg:col-span-2">
          {reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <p className="font-display text-xl text-muted-foreground">Be the first bride to review this piece</p>
              <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
                Your story helps another bride choose
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {reviews.map((r) => (
                <li key={r.id} className="flex gap-4 py-7 first:pt-0 sm:gap-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent font-display text-base text-gold-dark">
                    {r.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">{r.name}</span>
                      <time dateTime={r.createdAt} className="text-xs text-muted-foreground">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </time>
                    </div>
                    <StarRating rating={r.rating} size={12} className="mt-1.5" />
                    {r.title && <p className="mt-3 text-sm font-medium">{r.title}</p>}
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">{r.comment}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Write a review */}
        <div>
          {user ? (
            <form onSubmit={submit} className="border border-border/70 bg-card p-6 sm:p-8">
              <h3 className="font-display text-lg">Write a review</h3>
              <div className="mt-5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Your rating</span>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRating(i)}
                      aria-label={`${i} star${i > 1 ? 's' : ''}`}
                      aria-pressed={rating === i}
                      className="p-1.5"
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          i <= rating ? 'fill-gold text-gold' : 'text-muted-foreground/40 hover:text-gold/70'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Review title (optional)"
                maxLength={80}
                aria-label="Review title"
                className="mt-4 h-11 rounded-none"
              />
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share the fit, the fabric and how it made you feel…"
                rows={4}
                maxLength={1000}
                aria-label="Review comment"
                className="mt-3 rounded-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="mt-5 w-full bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:opacity-60"
              >
                {submitting ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : 'Submit review'}
              </button>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Reviews are published after a quick moderation.
              </p>
            </form>
          ) : (
            <div className="border border-border/70 bg-ivory p-8 text-center">
              <h3 className="font-display text-lg">Write a review</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Share your experience and help another bride find her ensemble.
              </p>
              <Link
                href={`/login?next=${encodeURIComponent(`/product/${productSlug}`)}`}
                className="mt-6 inline-flex items-center border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
              >
                Sign in to write a review
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
