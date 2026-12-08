'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { formatINR } from '@/lib/types'

interface SettingsResponse {
  settings: Record<string, string>
  integrations: {
    razorpay: string
    storage: string
    database: string
  }
}

const CARD = 'border border-border/70 bg-card'
const CARD_HEADER = 'px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground'
const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'
const PRIMARY_BTN =
  'inline-flex min-h-11 items-center justify-center bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50'

const SETTING_KEYS = [
  'store_name',
  'store_tagline',
  'support_email',
  'support_phone',
  'whatsapp',
  'instagram',
  'address',
  'announcement',
  'free_shipping_above',
  'flat_shipping',
] as const

export default function AdminSettingsPage() {
  const [form, setForm] = useState<Record<string, string>>({})
  const [integrations, setIntegrations] = useState<SettingsResponse['integrations'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/settings')
      const data = (await res.json()) as SettingsResponse & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to load settings')
      const map: Record<string, string> = {}
      for (const key of SETTING_KEYS) map[key] = data.settings[key] ?? ''
      setForm(map)
      setIntegrations(data.integrations)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    setSaving(true)
    try {
      const payload: Record<string, string> = {}
      for (const key of SETTING_KEYS) payload[key] = form[key] ?? ''
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to save settings')
      toast({ title: 'Settings saved', description: 'Your store details are updated.' })
    } catch (e) {
      toast({
        title: 'Save failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 p-6 lg:p-8">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
          <div className={`${CARD} space-y-6 p-5`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={`sk-${i}`} className="h-11 w-full" />
            ))}
          </div>
          <div className="space-y-6">
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-32 w-full" />
            </div>
            <div className={`${CARD} p-5`}>
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !integrations) {
    return (
      <div className="p-6 lg:p-8">
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-24 text-center">
          <p className="font-display text-2xl">{error || 'Settings could not be loaded'}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-11 items-center border border-border/70 bg-card px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:border-gold hover:text-gold-dark"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const razorpayConnected = integrations.razorpay === 'connected'
  const storageConnected = integrations.storage === 'cloudflare-r2'

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Store Settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">Identity, contact and shipping rules for your storefront</p>
          </div>
          <button type="button" onClick={() => void save()} disabled={saving} className={PRIMARY_BTN}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
        {/* LEFT — store details */}
        <section className={CARD}>
          <div className={CARD_HEADER}>Store</div>
          <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="store_name" className={LABEL}>
                Store Name
              </Label>
              <Input
                id="store_name"
                value={form.store_name ?? ''}
                onChange={(e) => set('store_name', e.target.value)}
                placeholder="Sri Vrinda"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="store_tagline" className={LABEL}>
                Tagline
              </Label>
              <Input
                id="store_tagline"
                value={form.store_tagline ?? ''}
                onChange={(e) => set('store_tagline', e.target.value)}
                placeholder="Premium bridal fashion"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="support_email" className={LABEL}>
                Support Email
              </Label>
              <Input
                id="support_email"
                type="email"
                value={form.support_email ?? ''}
                onChange={(e) => set('support_email', e.target.value)}
                placeholder="care@srivrinda.com"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="support_phone" className={LABEL}>
                Support Phone
              </Label>
              <Input
                id="support_phone"
                value={form.support_phone ?? ''}
                onChange={(e) => set('support_phone', e.target.value)}
                placeholder="+91 98765 43210"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="whatsapp" className={LABEL}>
                WhatsApp Number
              </Label>
              <Input
                id="whatsapp"
                value={form.whatsapp ?? ''}
                onChange={(e) => set('whatsapp', e.target.value)}
                placeholder="+91 98765 43210"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="instagram" className={LABEL}>
                Instagram URL
              </Label>
              <Input
                id="instagram"
                type="url"
                value={form.instagram ?? ''}
                onChange={(e) => set('instagram', e.target.value)}
                placeholder="https://instagram.com/srivrinda"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="address" className={LABEL}>
                Address
              </Label>
              <Textarea
                id="address"
                value={form.address ?? ''}
                onChange={(e) => set('address', e.target.value)}
                placeholder="Boutique address shown on the contact page"
                className="min-h-20"
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="announcement" className={LABEL}>
                Announcement
              </Label>
              <Textarea
                id="announcement"
                value={form.announcement ?? ''}
                onChange={(e) => set('announcement', e.target.value)}
                placeholder="Banner message shown across the store"
                className="min-h-20"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="free_shipping_above" className={LABEL}>
                Free Shipping Above
              </Label>
              <Input
                id="free_shipping_above"
                type="number"
                min={0}
                value={form.free_shipping_above ?? ''}
                onChange={(e) => set('free_shipping_above', e.target.value)}
                placeholder="999"
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                Orders above this amount ship free — currently {formatINR(Number(form.free_shipping_above) || 0)}
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="flat_shipping" className={LABEL}>
                Flat Shipping Fee
              </Label>
              <Input
                id="flat_shipping"
                type="number"
                min={0}
                value={form.flat_shipping ?? ''}
                onChange={(e) => set('flat_shipping', e.target.value)}
                placeholder="149"
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                Charged below the free threshold — currently {formatINR(Number(form.flat_shipping) || 0)}
              </p>
            </div>
          </div>
        </section>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* Integrations */}
          <section className={CARD}>
            <div className={CARD_HEADER}>Integrations</div>
            <div className="divide-y divide-border/60">
              <div className="flex items-start gap-3 px-5 py-4">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${razorpayConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Razorpay</p>
                  <p className="text-xs text-muted-foreground">
                    {razorpayConnected
                      ? 'Live keys active'
                      : 'Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET env vars on Vercel to accept real payments'}
                  </p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                  {razorpayConnected ? 'Connected' : 'Demo mode'}
                </span>
              </div>
              <div className="flex items-start gap-3 px-5 py-4">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${storageConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Storage</p>
                  <p className="text-xs text-muted-foreground">
                    {storageConnected
                      ? 'Product images upload to your R2 CDN subdomain'
                      : 'Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET & R2_PUBLIC_URL env vars to serve images from your Cloudflare R2 CDN'}
                  </p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                  {storageConnected ? 'R2 CDN' : 'Local'}
                </span>
              </div>
              <div className="flex items-start gap-3 px-5 py-4">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/40" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Database</p>
                  <p className="text-xs text-muted-foreground">{integrations.database}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Source code */}
          <section className={CARD}>
            <div className={CARD_HEADER}>Source Code</div>
            <div className="space-y-4 px-5 py-5">
              <div>
                <p className="text-sm font-semibold">Download the complete source</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Full Next.js project zip — deploy to Vercel or your VPS
                </p>
              </div>
              <a
                href="/api/download/source"
                className="flex min-h-11 items-center justify-center gap-2 border border-ink/25 bg-card px-6 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:border-gold hover:text-gold-dark"
              >
                <Download className="h-4 w-4" /> Download Source
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
