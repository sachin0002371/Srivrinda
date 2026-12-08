'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Heart, Loader2, LogOut, MapPin, Package, User } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useSession } from '@/components/site/providers'
import { toast } from '@/hooks/use-toast'

const NAV = [
  { href: '/account', label: 'Profile', icon: User },
  { href: '/account/orders', label: 'My Orders', icon: Package },
  { href: '/account/addresses', label: 'Addresses', icon: MapPin },
  { href: '/wishlist', label: 'Wishlist', icon: Heart },
]

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, setUser } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (!user && !loading) router.replace('/login?next=/account')
  }, [user, loading, router])

  const signOut = async () => {
    setSigningOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      toast({ title: 'Signed out', description: 'You have been signed out of your account.' })
      router.push('/')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-9 w-48 rounded-none" />
        <Skeleton className="mt-3 h-4 w-64 rounded-none" />
        <div className="mt-10 grid gap-10 lg:grid-cols-[220px,1fr]">
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded-none" />
            ))}
          </div>
          <div className="space-y-6">
            <Skeleton className="h-72 w-full rounded-none" />
            <Skeleton className="h-56 w-full rounded-none" />
          </div>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl">My Account</h1>
        <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px,1fr]">
        <nav className="min-w-0">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible lg:gap-0">
            {NAV.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/account' && pathname.startsWith(`${item.href}/`))
              return (
                <li key={item.href} className="shrink-0 lg:shrink">
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 whitespace-nowrap border-l-2 px-4 py-3 text-sm transition-colors ${
                      active
                        ? 'border-gold text-gold-dark'
                        : 'border-transparent text-muted-foreground hover:text-ink'
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              )
            })}

            <li className="shrink-0 lg:hidden">
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="flex items-center gap-3 whitespace-nowrap border-l-2 border-transparent px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingOut ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <LogOut className="h-4 w-4 shrink-0" />}
                Sign Out
              </button>
            </li>
          </ul>

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="mt-1 hidden w-full items-center gap-3 border-l-2 border-transparent px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60 lg:flex"
          >
            {signingOut ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <LogOut className="h-4 w-4 shrink-0" />}
            Sign Out
          </button>
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}
