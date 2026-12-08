'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Heart, Search, ShoppingBag, User, Menu, X, ChevronRight, LogOut, Package, MapPin, LayoutDashboard } from 'lucide-react'
import { useSession, useCart } from '@/components/site/providers'
import { formatINR, type ProductDTO } from '@/lib/types'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'

export interface HeaderCategory { id: string; name: string; slug: string }

const ANNOUNCE = 'Complimentary shipping on orders above ₹999 · Bespoke sizing on every silhouette · Handcrafted in India'

export function SiteHeader({ categories }: { categories: HeaderCategory[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, loading, setUser } = useSession()
  const { summary, setDrawerOpen } = useCart()
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<{ products: ProductDTO[]; categories: HeaderCategory[] }>({ products: [], categories: [] })
  const [mobileOpen, setMobileOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus()
  }, [searchOpen])

  // close menus when route changes (set-state-during-render pattern)
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setMobileOpen(false)
    setSearchOpen(false)
  }

  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) {
        setResults({ products: [], categories: [] })
        return
      }
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
        const data = await res.json()
        setResults({ products: data.products ?? [], categories: data.categories ?? [] })
      } catch { /* ignore */ }
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  const doSearch = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!q.trim()) return
    router.push(`/shop?search=${encodeURIComponent(q.trim())}`)
    setSearchOpen(false)
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.push('/')
    router.refresh()
  }

  const navLinks = [
    { href: '/shop', label: 'All Collections' },
    ...categories.map(c => ({ href: `/shop?category=${c.slug}`, label: c.name })),
    { href: '/contact', label: 'Contact' },
  ]

  const isCategoryActive = (slug: string) => pathname === '/shop' && false // category links are query-based

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* announcement */}
      <div className="bg-ink text-gold-soft/90 overflow-hidden">
        <div className="relative flex whitespace-nowrap py-1.5 text-[11px] tracking-[0.2em] uppercase">
          <div className="animate-marquee flex shrink-0 items-center">
            {[...Array(4)].map((_, i) => (
              <span key={i} className="px-8">{ANNOUNCE}</span>
            ))}
          </div>
        </div>
      </div>

      {/* main bar */}
      <div className="bg-background/95 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-20 items-center justify-between gap-4">
            {/* left: mobile menu / nav quick */}
            <div className="flex items-center gap-3 lg:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <button aria-label="Open menu" className="p-2 -ml-2"><Menu className="h-5 w-5" /></button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[85vw] max-w-sm bg-background p-0 flex flex-col">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  {/* drawer header */}
                  <div className="border-b border-gold/25 px-6 pt-6 pb-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo-black.png" alt="SriVrinda Fashion" className="h-12 w-auto object-contain" />
                    <p className="mt-2 text-[10px] uppercase tracking-[0.25em] text-gold-dark">
                      Ethnic &amp; Bridal Couture
                    </p>
                  </div>

                  {/* scrollable nav */}
                  <div className="flex-1 overflow-y-auto px-6 py-5">
                    <button
                      type="button"
                      onClick={() => { setMobileOpen(false); setSearchOpen(true) }}
                      className="mb-5 flex w-full items-center gap-3 border border-border/80 bg-card px-4 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:border-gold"
                    >
                      <Search className="h-4 w-4 text-gold-dark" />
                      <span>Search lehengas, sarees, gowns…</span>
                    </button>

                    <nav className="flex flex-col">
                      <Link
                        href="/"
                        className={`flex items-center justify-between border-b border-border/50 py-3.5 text-sm uppercase tracking-[0.16em] transition-colors hover:text-gold-dark ${pathname === '/' ? 'text-gold-dark font-medium' : 'text-ink'}`}
                      >
                        <span>Home</span>
                        <ChevronRight className="h-4 w-4 text-gold/70" />
                      </Link>
                      {navLinks.map(l => (
                        <Link
                          key={l.label}
                          href={l.href}
                          className="group flex items-center justify-between border-b border-border/50 py-3.5 text-sm uppercase tracking-[0.16em] text-ink transition-colors hover:text-gold-dark"
                        >
                          <span>{l.label}</span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-gold-dark" />
                        </Link>
                      ))}
                      <Link
                        href="/about"
                        className="group flex items-center justify-between border-b border-border/50 py-3.5 text-sm uppercase tracking-[0.16em] text-ink transition-colors hover:text-gold-dark"
                      >
                        <span>About Us</span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-gold-dark" />
                      </Link>
                    </nav>

                    {user?.role === 'ADMIN' && (
                      <Link href="/admin" className="mt-6 flex w-full items-center justify-center gap-2 border border-gold/60 bg-gold/10 px-4 py-3 text-xs font-medium uppercase tracking-[0.2em] text-gold-dark hover:bg-gold hover:text-ink transition-colors">
                        <LayoutDashboard className="h-4 w-4" /> Admin Panel
                      </Link>
                    )}
                  </div>

                  {/* drawer footer */}
                  <div className="border-t border-border/70 bg-ivory/60 px-6 py-4 text-xs text-muted-foreground space-y-1.5">
                    <div className="font-medium text-ink uppercase tracking-[0.2em] text-[10px] text-gold-dark">Client Care</div>
                    <div>
                      <a href="tel:+918800243787" className="hover:text-gold-dark transition-colors">+91 8800243787</a>
                      <span className="mx-2 text-border">·</span>
                      <a href="mailto:info@srivrinda.com" className="hover:text-gold-dark transition-colors">info@srivrinda.com</a>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
              <button aria-label="Search" onClick={() => setSearchOpen(v => !v)} className="hidden p-2 sm:block"><Search className="h-5 w-5" /></button>
            </div>

            {/* logo */}
            <Link href="/" className="flex items-center justify-start flex-1 lg:flex-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-black.png" alt="Sri Vrinda — Premium Bridal Fashion" className="h-12 md:h-14 w-auto object-contain" />
            </Link>

            {/* desktop nav */}
            <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-[13px] uppercase tracking-[0.15em]">
              <Link href="/" className={`hover:text-gold transition-colors ${pathname === '/' ? 'text-gold' : ''}`}>Home</Link>
              {categories.slice(0, 5).map(c => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className={`hover:text-gold transition-colors ${isCategoryActive(c.slug) ? 'text-gold' : ''}`}>
                  {c.name}
                </Link>
              ))}
            </nav>

            {/* icons */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button aria-label="Search" onClick={() => setSearchOpen(v => !v)} className="hidden lg:block rounded-full p-2.5 hover:bg-accent transition-colors" >
                <Search className="h-[18px] w-[18px]" />
              </button>
              <Link href="/wishlist" aria-label="Wishlist" className="rounded-full p-2.5 hover:bg-accent transition-colors">
                <Heart className="h-[18px] w-[18px]" />
              </Link>
              {loading ? (
                <span className="rounded-full p-2.5"><User className="h-[18px] w-[18px]" /></span>
              ) : user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button aria-label="Account" className="rounded-full p-2.5 hover:bg-accent transition-colors flex items-center gap-2">
                      <User className="h-[18px] w-[18px]" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="font-display text-base">{user.name ?? 'Account'}</div>
                      <div className="text-xs text-muted-foreground font-normal">{user.email}</div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {user.role === 'ADMIN' && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin"><LayoutDashboard className="mr-2 h-4 w-4" /> Admin Panel</Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link href="/account"><User className="mr-2 h-4 w-4" /> My Profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/orders"><Package className="mr-2 h-4 w-4" /> My Orders</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/addresses"><MapPin className="mr-2 h-4 w-4" /> Addresses</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                      <LogOut className="mr-2 h-4 w-4" /> Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link href="/login" aria-label="Sign in" className="rounded-full p-2.5 hover:bg-accent transition-colors">
                  <User className="h-[18px] w-[18px]" />
                </Link>
              )}
              <button aria-label="Bag" onClick={() => setDrawerOpen(true)} className="relative rounded-full p-2.5 hover:bg-accent transition-colors">
                <ShoppingBag className="h-[18px] w-[18px]" />
                {summary.count > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-white">
                    {summary.count}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* search panel */}
        {searchOpen && (
          <div className="border-t border-border bg-background">
            <div className="mx-auto max-w-3xl px-4 py-5">
              <form onSubmit={doSearch} className="flex items-center gap-3 border-b border-foreground/20 pb-3">
                <Search className="h-5 w-5 text-muted-foreground" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder="Search lehengas, sarees, gowns, accessories…"
                  className="flex-1 bg-transparent font-display text-lg outline-none placeholder:text-muted-foreground/60"
                />
                <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search"><X className="h-5 w-5" /></button>
              </form>
              {q.trim().length >= 2 && (
                <div className="mt-4 max-h-96 overflow-y-auto scrollbar-thin">
                  {results.categories.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {results.categories.map(c => (
                        <Link key={c.slug} href={`/shop?category=${c.slug}`} className="border border-gold/40 px-3 py-1 text-xs uppercase tracking-widest hover:bg-accent">
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {results.products.length === 0 && (
                    <p className="py-4 text-center text-sm text-muted-foreground">No matches for “{q}”. Try “lehenga”, “saree”, “gown”…</p>
                  )}
                  {results.products.map(p => (
                    <Link key={p.id} href={`/product/${p.slug}`} className="flex items-center gap-4 border-b border-border/60 py-3 hover:bg-accent/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0]} alt={p.name} className="h-14 w-11 object-cover" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.categoryName}</div>
                      </div>
                      <div className="text-sm text-gold-dark">{formatINR(p.price)}</div>
                    </Link>
                  ))}
                  {results.products.length > 0 && (
                    <button onClick={doSearch} className="mt-4 w-full border border-foreground/20 py-2 text-xs uppercase tracking-[0.2em] hover:bg-foreground hover:text-background">
                      View all results
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
