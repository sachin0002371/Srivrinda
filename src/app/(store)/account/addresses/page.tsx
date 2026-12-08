'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2, Lock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'

interface Address {
  id: string
  userId: string
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string | null
  city: string
  state: string
  pincode: string
  isDefault: boolean
  createdAt: string
}

const EMPTY_FORM = {
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
}

function AddressDialog({
  open,
  editing,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  editing: Address | null
  onOpenChange: (open: boolean) => void
  onSaved: (address: Address) => void
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setError(null)
      setForm(
        editing
          ? {
              label: editing.label,
              fullName: editing.fullName,
              phone: editing.phone,
              line1: editing.line1,
              line2: editing.line2 ?? '',
              city: editing.city,
              state: editing.state,
              pincode: editing.pincode,
              isDefault: editing.isDefault,
            }
          : EMPTY_FORM,
      )
    }
  }, [open, editing])

  const set = (key: keyof typeof EMPTY_FORM, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('PIN code must be exactly 6 digits.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(editing ? `/api/addresses/${editing.id}` : '/api/addresses', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: form.label,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          line1: form.line1.trim(),
          line2: form.line2.trim() || undefined,
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          isDefault: form.isDefault,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not save this address.')
        return
      }
      toast({
        title: editing ? 'Address updated' : 'Address saved',
        description: `${data.address.label} · ${data.address.city}`,
      })
      onSaved(data.address)
      onOpenChange(false)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-none border-border bg-card p-7 sm:p-8">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl">
            {editing ? 'Edit Address' : 'Add Address'}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {editing
              ? 'Update the details for this saved address.'
              : 'Save an address for faster checkout on future orders.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="address-label" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Label
            </Label>
            <Select value={form.label} onValueChange={(v) => set('label', v)}>
              <SelectTrigger id="address-label" className="h-11 w-40 rounded-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Home">Home</SelectItem>
                <SelectItem value="Work">Work</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="address-name" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Full Name
              </Label>
              <Input
                id="address-name"
                required
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address-phone" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Phone
              </Label>
              <Input
                id="address-phone"
                type="tel"
                inputMode="numeric"
                required
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value.replace(/[^\d+\s-]/g, ''))}
                className="h-11 rounded-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address-line1" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Address Line 1
            </Label>
            <Input
              id="address-line1"
              required
              autoComplete="address-line1"
              value={form.line1}
              onChange={(e) => set('line1', e.target.value)}
              placeholder="House / flat / street"
              className="h-11 rounded-none"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address-line2" className="flex items-baseline justify-between w-full">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Address Line 2</span>
              <span className="text-[11px] font-normal text-muted-foreground/70">Optional</span>
            </Label>
            <Input
              id="address-line2"
              autoComplete="address-line2"
              value={form.line2}
              onChange={(e) => set('line2', e.target.value)}
              placeholder="Landmark / area"
              className="h-11 rounded-none"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="address-city" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                City
              </Label>
              <Input
                id="address-city"
                required
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address-state" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                State
              </Label>
              <Input
                id="address-state"
                required
                autoComplete="address-level1"
                value={form.state}
                onChange={(e) => set('state', e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address-pincode" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                PIN Code
              </Label>
              <Input
                id="address-pincode"
                required
                inputMode="numeric"
                maxLength={6}
                autoComplete="postal-code"
                value={form.pincode}
                onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))}
                className="h-11 rounded-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Checkbox
              id="address-default"
              checked={form.isDefault}
              onCheckedChange={(c) => set('isDefault', c === true)}
              className="h-4 w-4"
            />
            <Label htmlFor="address-default" className="cursor-pointer text-sm text-muted-foreground">
              Set as my default address
            </Label>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Saving' : editing ? 'Save Changes' : 'Save Address'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[] | null>(null)
  const [signInRequired, setSignInRequired] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Address | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/addresses', { cache: 'no-store' })
      if (res.status === 401) {
        setSignInRequired(true)
        return
      }
      const data = await res.json()
      setAddresses(Array.isArray(data.addresses) ? data.addresses : [])
    } catch {
      setAddresses([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openAdd = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (address: Address) => {
    setEditing(address)
    setDialogOpen(true)
  }

  const handleSaved = (address: Address) => {
    setAddresses((list) => {
      if (!list) return [address]
      const exists = list.some((a) => a.id === address.id)
      const next = exists ? list.map((a) => (a.id === address.id ? address : a)) : [address, ...list]
      if (address.isDefault) {
        return next.map((a) => (a.id === address.id ? a : { ...a, isDefault: false }))
      }
      return next
    })
  }

  const deleteAddress = async (addressId: string) => {
    setDeletingId(addressId)
    try {
      const res = await fetch(`/api/addresses/${addressId}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}) as { error?: string })
      if (!res.ok) {
        toast({
          title: 'Could not delete address',
          description: data.error ?? 'Please try again.',
          variant: 'destructive',
        })
        return
      }
      toast({ title: 'Address deleted' })
      await load()
    } catch {
      toast({ title: 'Could not delete address', variant: 'destructive' })
    } finally {
      setDeletingId(null)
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
          Sign in to manage your saved delivery addresses.
        </p>
        <Link
          href="/login?next=/account/addresses"
          className="mt-8 inline-flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          Sign In <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  if (!addresses) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56 rounded-none" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-52 w-full rounded-none" />
          <Skeleton className="h-52 w-full rounded-none" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xl">Saved Addresses</h2>
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {addresses.length} {addresses.length === 1 ? 'Address' : 'Addresses'}
          </span>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          <Plus className="h-4 w-4" /> Add Address
        </button>
      </header>

      {addresses.length === 0 ? (
        <div className="mt-6 flex flex-col items-center border border-border/70 bg-card px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center border border-ink/15 text-gold-dark">
            <MapPin className="h-5 w-5" />
          </span>
          <h3 className="mt-6 font-display text-2xl">No saved addresses yet</h3>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Save an address to check out faster and receive your couture pieces without typing it all again.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-8 inline-flex h-11 items-center gap-2 bg-ink px-6 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
          >
            <Plus className="h-4 w-4" /> Add Address
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="border border-border/70 bg-card p-6 transition-colors hover:border-gold-soft/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-ink/15 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  {a.label}
                </span>
                {a.isDefault && (
                  <span className="bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
                    Default
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm font-medium">{a.fullName}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{a.phone}</p>
              <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                {a.line1}
                {a.line2 ? <>, {a.line2}</> : null}
                <br />
                {a.city}, {a.state} {a.pincode}
              </p>

              <div className="mt-5 flex gap-3 border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={() => openEdit(a)}
                  className="inline-flex h-11 items-center gap-2 border border-ink/20 px-4 text-xs font-medium uppercase tracking-[0.15em] text-ink transition-colors hover:border-gold hover:text-gold-dark"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-11 items-center gap-2 border border-destructive/40 px-4 text-xs font-medium uppercase tracking-[0.15em] text-destructive transition-colors hover:bg-destructive/5"
                    >
                      {deletingId === a.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="max-w-sm rounded-none border-border bg-card p-7">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-display text-xl">Delete this address?</AlertDialogTitle>
                      <AlertDialogDescription className="text-sm text-muted-foreground">
                        Your {a.label.toLowerCase()} address for {a.city} will be permanently removed.
                        {a.isDefault && ' Another address will become your default.'}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-3">
                      <AlertDialogCancel className="h-11 rounded-none border-ink/25 text-xs font-semibold uppercase tracking-[0.15em] hover:bg-transparent hover:text-gold-dark">
                        Keep Address
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => void deleteAddress(a.id)}
                        className="h-11 rounded-none bg-destructive text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddressDialog
        open={dialogOpen}
        editing={editing}
        onOpenChange={setDialogOpen}
        onSaved={handleSaved}
      />
    </div>
  )
}
