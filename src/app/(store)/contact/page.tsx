'use client'

import { useState } from 'react'
import { MapPin, Phone, Mail, Clock, Instagram, Facebook, Loader2, Send } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        toast({ title: 'Message sent', description: data.message })
        setForm({ name: '', email: '', phone: '', subject: '', message: '' })
      } else {
        toast({ title: 'Please check', description: data.error, variant: 'destructive' })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center">
        <span className="text-xs uppercase tracking-luxe text-gold-dark">We reply within 24 hours</span>
        <h1 className="mt-3 font-display text-3xl sm:text-4xl">Consult the Atelier</h1>
        <p className="mt-3 max-w-lg mx-auto text-sm text-muted-foreground">
          Sizing questions, styling advice, order updates or a bespoke request — write to us and a real stylist will help.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[380px,1fr]">
        {/* info column */}
        <aside className="space-y-6">
          <div className="border border-border/70 bg-card p-6 space-y-5">
            <div className="flex gap-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <div className="text-sm">
                <div className="font-medium">Delhi Showroom</div>
                <div className="mt-1 text-muted-foreground">
                  First Floor, A 2/50, Lal Quarters Rd,<br />
                  Block A, Krishna Nagar, Delhi 110051, India
                </div>
                <a
                  href="https://g.page/r/CeMcpnNVui-WEAI/"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-block text-xs text-gold-dark underline underline-offset-4 hover:text-ink"
                >
                  Show on Google Maps
                </a>
                <div className="mt-2 text-xs text-muted-foreground">
                  Serving Worldwide | Based in Noida, India (201301)
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <div className="text-sm">
                <a href="tel:+918800243787" className="block font-medium hover:text-gold-dark">+91 8800243787</a>
                <a href="tel:+911171572488" className="mt-0.5 block font-medium text-muted-foreground hover:text-gold-dark">+91 1171572488</a>
                <div className="mt-1 text-muted-foreground">Mon–Sat, 10 am – 7 pm IST</div>
              </div>
            </div>
            <div className="flex gap-4">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <div className="text-sm">
                <a href="mailto:info@srivrinda.com" className="font-medium hover:text-gold-dark">info@srivrinda.com</a>
                <div className="mt-1 text-muted-foreground">Replies within 24 hours</div>
              </div>
            </div>
            <div className="flex gap-4 border-t border-border/70 pt-5">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <div className="text-sm">
                <div className="font-medium">Video styling sessions</div>
                <div className="mt-1 text-muted-foreground">
                  <a href="https://wa.me/918800243787" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-gold-dark">
                    Book a free 20-minute consult on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
          <a href="https://www.instagram.com/srivrindafashion/" target="_blank" rel="noreferrer" className="flex items-center justify-between border border-border/70 bg-ink p-6 text-white transition-colors hover:border-gold">
            <div className="flex items-center gap-4">
              <Instagram className="h-5 w-5 text-gold" />
              <div className="text-sm">
                <div className="font-medium">@srivrindafashion</div>
                <div className="mt-0.5 text-xs text-white/60">New drops &amp; behind-the-scenes karigari</div>
              </div>
            </div>
          </a>
          <a href="https://www.facebook.com/profile.php?id=61564906180041" target="_blank" rel="noreferrer" className="flex items-center justify-between border border-border/70 bg-card p-6 transition-colors hover:border-gold">
            <div className="flex items-center gap-4">
              <Facebook className="h-5 w-5 text-gold-dark" />
              <div className="text-sm">
                <div className="font-medium">SriVrinda Fashion on Facebook</div>
                <div className="mt-0.5 text-xs text-muted-foreground">Latest collections &amp; bridal updates</div>
              </div>
            </div>
          </a>
        </aside>

        {/* form */}
        <form onSubmit={submit} className="border border-border/70 bg-card p-6 sm:p-8">
          <h2 className="font-display text-xl">Send a Message</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="c-name">Your name *</Label>
              <Input id="c-name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="c-email">Email *</Label>
              <Input id="c-email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="c-phone">Phone (optional)</Label>
              <Input id="c-phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="c-subject">Subject</Label>
              <Input id="c-subject" placeholder="Order help / styling / bespoke" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className="mt-1.5" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="c-message">Message *</Label>
              <Textarea id="c-message" required rows={6} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className="mt-1.5" placeholder="Tell us everything — we love details." />
            </div>
          </div>
          <button disabled={busy} className="mt-7 flex items-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send Message
          </button>
        </form>
      </div>
    </div>
  )
}
