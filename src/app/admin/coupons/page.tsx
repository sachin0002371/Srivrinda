'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Plus, Ticket, Trash2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/hooks/use-toast'
import { formatINR } from '@/lib/types'

interface CouponDTO {
  id: string
  code: string
  type: 'PERCENT' | 'FLAT'
  value: number
  minAmount: number
  maxDiscount: number | null
  usageLimit: number | null
  usedCount: number
  active: boolean
  expiresAt: string | null
  createdAt: string
}

const CARD = 'border border-border/70 bg-card'
const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'
const PRIMARY_BTN =
  'inline-flex min-h-11 items-center justify-center bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex min-h-11 items-center justify-center border border-border/70 bg-card px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-50'

interface FormState {
  code: string
  type: 'PERCENT' | 'FLAT'
  value: string
  minAmount: string
  maxDiscount: string
  usageLimit: string
  expiresAt: string
  active: boolean
}

const EMPTY_FORM: FormState = {
  code: '',
  type: 'PERCENT',
  value: '',
  minAmount: '',
  maxDiscount: '',
  usageLimit: '',
  expiresAt: '',
  active: true,
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<CouponDTO | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/coupons')
      const data = (await res.json()) as { coupons: CouponDTO[]; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to load coupons')
      setCoupons(data.coupons)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const submitForm = async () => {
    if (!form.code.trim() || !form.value) {
      setFormError('Code and value are required.')
      return
    }
    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: Number(form.value),
        minAmount: form.minAmount ? Number(form.minAmount) : 0,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
        expiresAt: form.expiresAt || undefined,
        active: form.active,
      }
      if (form.type === 'PERCENT' && form.maxDiscount) {
        // maxAmount mirrors maxDiscount for the API payload
        payload.maxDiscount = Number(form.maxDiscount)
        payload.maxAmount = Number(form.maxDiscount)
      }
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { coupon?: CouponDTO; error?: string }
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      toast({
        title: 'Coupon created',
        description: `${data.coupon?.code ?? form.code} is ready to use at checkout.`,
      })
      setDialogOpen(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleActive = async (coupon: CouponDTO, next: boolean) => {
    // Optimistic update
    setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? { ...c, active: next } : c)))
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      })
      const data = (await res.json()) as { coupon?: CouponDTO; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to update coupon')
    } catch (e) {
      // Revert on failure
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? { ...c, active: coupon.active } : c)))
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/coupons/${deleteTarget.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to delete coupon')
      toast({ title: 'Coupon deleted', description: `${deleteTarget.code} removed.` })
      setDeleteTarget(null)
      await load()
    } catch (e) {
      toast({
        title: 'Delete failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Coupons</h1>
            <p className="mt-1 text-sm text-muted-foreground">Discount codes applied at checkout</p>
          </div>
          <button type="button" onClick={() => setDialogOpen(true)} className={PRIMARY_BTN}>
            <Plus className="mr-2 h-4 w-4" /> Create Coupon
          </button>
        </div>
      </header>

      {/* Body */}
      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-16 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-lg">{error}</p>
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className={CARD}>
          <div className="overflow-x-auto">
            <Table>
              <TableBody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={`sk-${i}`} className="border-border/60">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j} className="px-4 py-4">
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : coupons.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Ticket className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-lg">No coupons yet — create your first offer</p>
          <p className="text-sm text-muted-foreground">Discount codes live instantly at checkout.</p>
        </div>
      ) : (
        <div className={CARD}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70 hover:bg-transparent">
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Code</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Type</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Value</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Min. Order</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Usage</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Expires</TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Active</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((c) => {
                  const expired = c.expiresAt ? new Date(c.expiresAt).getTime() < Date.now() : false
                  return (
                    <TableRow key={c.id} className="border-border/60 hover:bg-accent/30">
                      <TableCell className="px-4 py-3 font-mono font-semibold">{c.code}</TableCell>
                      <TableCell className="px-4 py-3">
                        {c.type === 'PERCENT' ? (
                          <span className="inline-flex min-h-6 items-center rounded-full border border-gold/40 bg-gold/10 px-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold-dark">
                            % Off
                          </span>
                        ) : (
                          <span className="inline-flex min-h-6 items-center rounded-full border border-border/70 px-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                            Flat
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 font-semibold">
                        {c.type === 'PERCENT' ? `${c.value}%` : formatINR(c.value)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-muted-foreground">
                        {c.minAmount > 0 ? formatINR(c.minAmount) : '—'}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-muted-foreground">
                        {c.usedCount} / {c.usageLimit ?? 'Unlimited'}
                      </TableCell>
                      <TableCell className={`px-4 py-3 ${expired ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {c.expiresAt ? `${expired ? 'Expired · ' : ''}${formatDate(c.expiresAt)}` : 'No expiry'}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Switch
                          checked={c.active}
                          onCheckedChange={(checked) => void toggleActive(c, checked)}
                          aria-label={`Toggle active for ${c.code}`}
                        />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.code}`}
                          className="inline-flex h-11 w-11 items-center justify-center border border-border/70 text-destructive transition-colors hover:border-destructive hover:bg-destructive hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Create Coupon</DialogTitle>
            <DialogDescription>Discount code customers apply at checkout.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-code" className={LABEL}>
                Code
              </Label>
              <Input
                id="coupon-code"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. WEDDING10"
                className="h-11 font-mono uppercase"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-type" className={LABEL}>
                Type
              </Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as 'PERCENT' | 'FLAT' }))}>
                <SelectTrigger id="coupon-type" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Percent off</SelectItem>
                  <SelectItem value="FLAT">Flat amount off</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-value" className={LABEL}>
                {form.type === 'PERCENT' ? 'Percent (1–90)' : 'Amount (rupees)'}
              </Label>
              <Input
                id="coupon-value"
                type="number"
                min={1}
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                placeholder={form.type === 'PERCENT' ? '10' : '1000'}
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-min" className={LABEL}>
                Minimum Order (optional)
              </Label>
              <Input
                id="coupon-min"
                type="number"
                min={0}
                value={form.minAmount}
                onChange={(e) => setForm((f) => ({ ...f, minAmount: e.target.value }))}
                placeholder="e.g. 5000"
                className="h-11"
              />
            </div>
            {form.type === 'PERCENT' && (
              <div className="grid gap-1.5">
                <Label htmlFor="coupon-max" className={LABEL}>
                  Max Discount (optional)
                </Label>
                <Input
                  id="coupon-max"
                  type="number"
                  min={0}
                  value={form.maxDiscount}
                  onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))}
                  placeholder="e.g. 2000"
                  className="h-11"
                />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-limit" className={LABEL}>
                Usage Limit (optional)
              </Label>
              <Input
                id="coupon-limit"
                type="number"
                min={0}
                value={form.usageLimit}
                onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
                placeholder="e.g. 50"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="coupon-expiry" className={LABEL}>
                Expiry (optional)
              </Label>
              <Input
                id="coupon-expiry"
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                className="h-11"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <Switch
                id="coupon-active"
                checked={form.active}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))}
              />
              <Label htmlFor="coupon-active" className={LABEL}>
                Active
              </Label>
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter className="mt-2">
            <button type="button" onClick={() => setDialogOpen(false)} className={SECONDARY_BTN}>
              Cancel
            </button>
            <button type="button" onClick={() => void submitForm()} disabled={submitting} className={PRIMARY_BTN}>
              {submitting ? 'Creating…' : 'Create Coupon'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Delete coupon?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes “{deleteTarget?.code}”. Customers will no longer be able to apply it at checkout.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-destructive text-white hover:bg-destructive/90"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
