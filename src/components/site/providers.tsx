'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { SessionUser, CartSummary } from '@/lib/types'

// ---------------- session ----------------
const SessionCtx = createContext<{
  user: SessionUser | null
  loading: boolean
  refresh: () => Promise<SessionUser | null>
  setUser: (u: SessionUser | null) => void
}>({ user: null, loading: true, refresh: async () => null, setUser: () => {} })

export function useSession() {
  return useContext(SessionCtx)
}

// ---------------- cart ----------------
const emptySummary: CartSummary = {
  items: [], subtotal: 0, mrpTotal: 0, count: 0,
  freeShippingAbove: 999, flatShipping: 149,
}

const CartCtx = createContext<{
  summary: CartSummary
  loading: boolean
  adding: string | null
  drawerOpen: boolean
  setDrawerOpen: (v: boolean) => void
  refresh: () => Promise<void>
  addItem: (productId: string, size: string | null, qty?: number) => Promise<boolean>
  updateItem: (itemId: string, qty: number) => Promise<void>
  removeItem: (itemId: string) => Promise<void>
  clearCart: () => Promise<void>
}>({
  summary: emptySummary, loading: false, adding: null, drawerOpen: false, setDrawerOpen: () => {},
  refresh: async () => {},
  addItem: async () => false, updateItem: async () => {}, removeItem: async () => {}, clearCart: async () => {},
})

export function useCart() {
  return useContext(CartCtx)
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [summary, setSummary] = useState<CartSummary>(emptySummary)
  const [cartLoading, setCartLoading] = useState(true)
  const [adding, setAdding] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      const data = await res.json()
      setUser(data.user ?? null)
      return data.user ?? null
    } catch {
      setUser(null)
      return null
    } finally {
      setSessionLoading(false)
    }
  }, [])

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' })
      const data = await res.json()
      setSummary(data.summary ?? emptySummary)
    } catch {
      /* keep old */
    } finally {
      setCartLoading(false)
    }
  }, [])

  const prevUserIdRef = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    refreshSession()
    refreshCart()
  }, [refreshSession, refreshCart])

  // reload cart only when the user actually logs in or logs out after initial load
  useEffect(() => {
    if (sessionLoading) return
    const currentId = user?.id ?? null
    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentId
      return
    }
    if (prevUserIdRef.current !== currentId) {
      prevUserIdRef.current = currentId
      refreshCart()
    }
  }, [sessionLoading, user?.id, refreshCart])

  const addItem = useCallback(async (productId: string, size: string | null, qty = 1) => {
    setAdding(productId)
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, size, qty }),
      })
      const data = await res.json()
      if (!res.ok) {
        const { toast } = await import('@/hooks/use-toast')
        toast({ title: 'Could not add', description: data.error ?? 'Please try again.', variant: 'destructive' })
        return false
      }
      setSummary(data.summary)
      setDrawerOpen(true)
      return true
    } finally {
      setAdding(null)
    }
  }, [])

  const updateItem = useCallback(async (itemId: string, qty: number) => {
    // optimistic
    setSummary(s => ({
      ...s,
      items: s.items.map(i => (i.id === itemId ? { ...i, qty } : i)),
    }))
    const res = await fetch('/api/cart', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, qty }),
    })
    if (res.ok) {
      const data = await res.json()
      setSummary(data.summary)
    }
  }, [])

  const removeItem = useCallback(async (itemId: string) => {
    const res = await fetch(`/api/cart?itemId=${itemId}`, { method: 'DELETE' })
    if (res.ok) {
      const data = await res.json()
      setSummary(data.summary)
    }
  }, [])

  const clearCart = useCallback(async () => {
    const res = await fetch('/api/cart?all=true', { method: 'DELETE' })
    if (res.ok) setSummary(emptySummary)
  }, [])

  const sessionValue = useMemo(
    () => ({ user, loading: sessionLoading, refresh: refreshSession, setUser }),
    [user, sessionLoading, refreshSession],
  )
  const cartValue = useMemo(
    () => ({ summary, loading: cartLoading, adding, drawerOpen, setDrawerOpen, refresh: refreshCart, addItem, updateItem, removeItem, clearCart }),
    [summary, cartLoading, adding, drawerOpen, refreshCart, addItem, updateItem, removeItem, clearCart],
  )

  return (
    <SessionCtx.Provider value={sessionValue}>
      <CartCtx.Provider value={cartValue}>{children}</CartCtx.Provider>
    </SessionCtx.Provider>
  )
}
