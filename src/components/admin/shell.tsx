'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Shirt,
  Star,
  Ticket,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

export interface AdminShellUser {
  id: string
  name: string | null
  email: string
  permissions: string[]
}

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  perm?: string
}

const NAV: NavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: Shirt, perm: 'products' },
  { label: 'Orders', href: '/admin/orders', icon: Package, perm: 'orders' },
  { label: 'Customers', href: '/admin/customers', icon: Users, perm: 'customers' },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree, perm: 'products' },
  { label: 'Coupons', href: '/admin/coupons', icon: Ticket, perm: 'coupons' },
  { label: 'Reviews', href: '/admin/reviews', icon: Star, perm: 'reviews' },
  { label: 'Team', href: '/admin/team', icon: ShieldCheck, perm: 'team' },
  { label: 'Settings', href: '/admin/settings', icon: Settings, perm: 'settings' },
]

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'A'
  )
}

function isActive(pathname: string, href: string): boolean {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
}

function navLinkClass(active: boolean): string {
  const base = 'flex items-center gap-3 border-l-2 px-4 py-2.5 text-sm transition-colors'
  return active
    ? `${base} border-gold bg-gold/10 text-gold`
    : `${base} border-transparent text-ivory/70 hover:bg-white/5 hover:text-ivory`
}

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[]
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href)
        return (
          <li key={item.href}>
            <Link href={item.href} onClick={onNavigate} className={navLinkClass(active)}>
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function UserBlock({
  user,
  signingOut,
  onSignOut,
  onNavigate,
}: {
  user: AdminShellUser
  signingOut: boolean
  onSignOut: () => void
  onNavigate?: () => void
}) {
  const displayName = user.name || user.email
  return (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/20 text-xs font-semibold text-gold">
          {initialsOf(displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ivory">{displayName}</p>
          <p className="truncate text-xs text-ivory/50">{user.email}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          onClick={onNavigate}
          className="inline-flex items-center gap-2 px-1 py-2 text-xs text-ivory/60 transition-colors hover:text-gold"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Storefront
        </a>
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-2 px-1 py-2 text-xs text-ivory/60 transition-colors hover:text-rose-300 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {signingOut ? 'Signing out…' : 'Sign Out'}
        </button>
      </div>
    </div>
  )
}

export function AdminShell({ user, children }: { user: AdminShellUser; children: React.ReactNode }) {
  const pathname = usePathname()
  const [navOpen, setNavOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const can = (perm?: string) =>
    !perm || user.permissions.includes('full') || user.permissions.includes(perm)
  const items = NAV.filter((i) => can(i.perm))

  async function signOut() {
    setSigningOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {
      console.error('Sign out failed', e)
    }
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen bg-ivory">
      {/* ---------- desktop sidebar ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-ink lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-white.png" alt="Sri Vrinda Admin" className="h-8 w-auto object-contain" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Admin</span>
        </div>
        <nav className="scrollbar-thin flex-1 overflow-y-auto py-4">
          <p className="px-6 pb-2 text-[10px] font-medium uppercase tracking-[0.2em] text-ivory/40">Manage</p>
          <NavLinks items={items} pathname={pathname} />
        </nav>
        <UserBlock user={user} signingOut={signingOut} onSignOut={signOut} />
      </aside>

      {/* ---------- mobile top bar ---------- */}
      <div className="sticky top-0 z-40 flex h-14 items-center gap-3 bg-ink px-4 text-white lg:hidden">
        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open admin navigation"
              className="flex h-11 w-11 items-center justify-center rounded-md text-ivory/80 transition-colors hover:text-ivory"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="flex h-full w-80 max-w-[20rem] flex-col gap-0 border-r-0 bg-ink p-0 text-ivory sm:max-w-[20rem]"
          >
            <SheetHeader className="space-y-0 border-b border-white/10 px-4 py-3 text-left">
              <SheetTitle asChild>
                <span className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo-white.png"
                    alt="Sri Vrinda"
                    className="h-7 w-auto object-contain"
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Admin</span>
                </span>
              </SheetTitle>
              <SheetDescription className="sr-only">Sri Vrinda admin navigation</SheetDescription>
            </SheetHeader>
            <nav className="scrollbar-thin flex-1 overflow-y-auto py-4">
              <NavLinks
                items={items}
                pathname={pathname}
                onNavigate={() => setNavOpen(false)}
              />
            </nav>
            <UserBlock
              user={user}
              signingOut={signingOut}
              onSignOut={signOut}
              onNavigate={() => setNavOpen(false)}
            />
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-white.png"
            alt="Sri Vrinda"
            className="h-6 w-auto object-contain"
          />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Admin</span>
        </div>
      </div>

      {/* ---------- content ---------- */}
      <div className="min-h-screen bg-ivory lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  )
}
