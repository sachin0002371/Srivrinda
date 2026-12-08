'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Instagram, Facebook, Mail, Phone, MapPin, ArrowRight } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export interface FooterCategory { name: string; slug: string }

export function SiteFooter({ categories }: { categories: FooterCategory[] }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (res.ok) {
        toast({ title: 'Subscribed', description: data.message })
        setEmail('')
      } else {
        toast({ title: 'Please check', description: data.error, variant: 'destructive' })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <footer className="bg-ink text-ivory/80 mt-auto">
      {/* newsletter band */}
      <div className="border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12">
          <div className="text-center lg:text-left">
            <h3 className="font-display text-2xl text-white">Join our newsletter and get ₹500 for your first order</h3>
            <p className="mt-1 text-sm text-ivory/60">Early access to new bridal couture drops, trunk shows &amp; styling notes.</p>
          </div>
          <form onSubmit={subscribe} className="flex w-full max-w-md gap-0">
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 bg-white/5 border border-gold/40 border-r-0 px-4 py-3 text-sm text-white outline-none placeholder:text-ivory/40 focus:border-gold"
            />
            <button disabled={busy} className="bg-gold px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-ink hover:bg-gold-dark transition-colors disabled:opacity-60">
              {busy ? '…' : <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>

      {/* main */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.png" alt="Sri Vrinda" className="h-16 w-auto object-contain" />
          <p className="mt-5 text-sm leading-6 text-ivory/60 max-w-xs">
            Premium Bridal Lehenga, Saree, Suit, Gown &amp; Indo Western Wear — serving worldwide from Delhi &amp; Noida, India.
          </p>
          <div className="mt-6 flex gap-3">
            <a href="https://www.instagram.com/srivrindafashion/" target="_blank" rel="noreferrer" aria-label="Instagram" className="border border-white/15 p-2 hover:border-gold hover:text-gold transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="https://www.facebook.com/profile.php?id=61564906180041" target="_blank" rel="noreferrer" aria-label="Facebook" className="border border-white/15 p-2 hover:border-gold hover:text-gold transition-colors"><Facebook className="h-4 w-4" /></a>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Shop</h4>
          <ul className="mt-5 space-y-3 text-sm">
            {categories.map(c => (
              <li key={c.slug}><Link href={`/shop?category=${c.slug}`} className="hover:text-gold transition-colors">{c.name}</Link></li>
            ))}
            <li><Link href="/shop" className="hover:text-gold transition-colors">All Collections</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Client Care</h4>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link href="/about" className="hover:text-gold transition-colors">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-gold transition-colors">Contact Us</Link></li>
            <li><Link href="/policies/shipping-returns" className="hover:text-gold transition-colors">Shipping &amp; Returns</Link></li>
            <li><Link href="/policies/privacy" className="hover:text-gold transition-colors">Privacy Policy</Link></li>
            <li><Link href="/policies/terms" className="hover:text-gold transition-colors">Terms of Service</Link></li>
            <li><Link href="/account/orders" className="hover:text-gold transition-colors">Track Order</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Contact &amp; Store</h4>
          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>
                <a href="https://g.page/r/CeMcpnNVui-WEAI/" target="_blank" rel="noreferrer" className="hover:text-gold transition-colors">
                  First Floor, A 2/50, Lal Quarters Rd, Block A, Krishna Nagar, Delhi 110051
                </a>
                <span className="block mt-1 text-xs text-ivory/50">Serving Worldwide | Based in Noida, India (201301)</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div className="space-y-1">
                <a href="tel:+918800243787" className="block hover:text-gold transition-colors">+91 8800243787</a>
                <a href="tel:+911171572488" className="block hover:text-gold transition-colors text-ivory/70">+91 1171572488</a>
              </div>
            </li>
            <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><a href="mailto:info@srivrinda.com" className="hover:text-gold transition-colors">info@srivrinda.com</a></li>
          </ul>
        </div>
      </div>

      {/* bottom */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/50">
          <div>Copyright © {new Date().getFullYear()} SriVrinda Fashion. All Rights Reserved.</div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 tracking-widest uppercase">UPI · Cards · Net Banking · COD</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
